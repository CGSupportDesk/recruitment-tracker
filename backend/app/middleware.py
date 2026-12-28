"""Small response middleware used by the constrained Oracle API."""

import gzip
from collections.abc import Awaitable, Callable

from starlette.types import ASGIApp, Message, Receive, Scope, Send


def accepts_gzip(header: str) -> bool:
    """Return whether the client explicitly permits gzip content encoding."""
    wildcard_quality: float | None = None
    for item in header.split(','):
        parts = [part.strip() for part in item.split(';')]
        coding = parts[0].lower()
        quality = 1.0
        for parameter in parts[1:]:
            name, separator, value = parameter.partition('=')
            if separator and name.strip().lower() == 'q':
                try:
                    quality = float(value.strip())
                except ValueError:
                    quality = 0.0
        if coding == 'gzip':
            return quality > 0
        if coding == '*':
            wildcard_quality = quality
    return bool(wildcard_quality and wildcard_quality > 0)


class JsonCompressionMiddleware:
    """Compress sufficiently large JSON responses without touching resume files.

    Search and dashboard responses are text-heavy JSON payloads, while resume
    previews are already compressed binary documents. Limiting compression to
    JSON keeps the public API payloads small without adding CPU or buffering
    pressure to the PDF/DOCX preview path.
    """

    def __init__(self, app: ASGIApp, minimum_size: int = 1024, compresslevel: int = 5) -> None:
        self.app = app
        self.minimum_size = minimum_size
        self.compresslevel = compresslevel

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope.get('type') != 'http' or scope.get('method') == 'HEAD':
            await self.app(scope, receive, send)
            return

        accept_encoding = next(
            (value.decode('latin-1') for key, value in scope.get('headers', []) if key.lower() == b'accept-encoding'),
            '',
        ).lower()
        if not accepts_gzip(accept_encoding):
            await self.app(scope, receive, send)
            return

        response_start: Message | None = None
        chunks: list[bytes] = []
        compress = False

        async def send_wrapper(message: Message) -> None:
            nonlocal response_start, compress
            if message['type'] == 'http.response.start':
                response_start = message
                headers = message.get('headers', [])
                content_type = next(
                    (value.decode('latin-1').lower() for key, value in headers if key.lower() == b'content-type'),
                    '',
                )
                existing_encoding = any(key.lower() == b'content-encoding' for key, _ in headers)
                compress = content_type.startswith('application/json') and not existing_encoding
                if not compress:
                    await send(message)
                return

            if message['type'] != 'http.response.body' or not compress:
                await send(message)
                return

            chunks.append(message.get('body', b''))
            if message.get('more_body', False):
                return

            body = b''.join(chunks)
            if len(body) < self.minimum_size:
                await send(response_start)  # type: ignore[arg-type]
                await send({'type': 'http.response.body', 'body': body, 'more_body': False})
                return

            compressed = gzip.compress(body, compresslevel=self.compresslevel, mtime=0)
            headers = [
                (key, value)
                for key, value in response_start.get('headers', [])  # type: ignore[union-attr]
                if key.lower() not in {b'content-length', b'content-encoding'}
            ]
            headers.extend([(b'content-encoding', b'gzip'), (b'content-length', str(len(compressed)).encode('ascii'))])
            vary_index = next((index for index, (key, _) in enumerate(headers) if key.lower() == b'vary'), None)
            if vary_index is None:
                headers.append((b'vary', b'Accept-Encoding'))
            else:
                vary_value = headers[vary_index][1].decode('latin-1')
                vary_tokens = {token.strip().lower() for token in vary_value.split(',')}
                if 'accept-encoding' not in vary_tokens and '*' not in vary_tokens:
                    headers[vary_index] = (headers[vary_index][0], f'{vary_value}, Accept-Encoding'.encode('latin-1'))
            await send({**response_start, 'headers': headers})  # type: ignore[arg-type]
            await send({'type': 'http.response.body', 'body': compressed, 'more_body': False})

        await self.app(scope, receive, send_wrapper)
