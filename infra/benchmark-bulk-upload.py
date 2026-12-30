"""Benchmark bulk resume intake against an explicitly approved staging target.

This harness creates synthetic PDF bytes and calls the multipart bulk endpoint.
It refuses the live truhyre domains and requires ``--allow-staging`` so a load
test cannot accidentally create candidate records in production. Credentials
are read only from environment variables and are never printed.

The target staging database will contain synthetic candidates after a run;
clean those records through the normal staging reset process rather than
pointing this script at production.
"""

from __future__ import annotations

import argparse
import json
import os
import statistics
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor


LIVE_HOSTS = {
    'api.theclosinggap.net',
    'truhyre.theclosinggap.net',
    'careers.theclosinggap.net',
}


def request_json(url: str, *, method: str = 'GET', body: dict | None = None, token: str | None = None) -> tuple[int, dict]:
    data = json.dumps(body).encode() if body is not None else None
    headers = {'Content-Type': 'application/json'} if body is not None else {}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.status, json.loads(response.read())


def synthetic_pdf(sequence: int) -> bytes:
    """Return a small valid-enough PDF payload with a unique fingerprint."""
    # Resume validation intentionally checks the PDF signature before the
    # asynchronous extractor opens the document. Keeping the payload tiny and
    # unique makes this benchmark measure intake/storage rather than document
    # generation or network download size.
    text = f'Synthetic truhyre staging resume {sequence}'
    stream = f'BT /F1 10 Tf 20 100 Td ({text}) Tj ET'.encode()
    objects = [
        b'1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
        b'2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
        b'3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >> endobj',
        b'4 0 obj << /Length ' + str(len(stream)).encode() + b' >> stream\n' + stream + b'\nendstream endobj',
        b'5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    ]
    output = bytearray(b'%PDF-1.4\n')
    offsets = [0]
    for obj in objects:
        offsets.append(len(output))
        output.extend(obj + b'\n')
    xref = len(output)
    output.extend(f'xref\n0 {len(objects) + 1}\n'.encode())
    output.extend(b'0000000000 65535 f \n')
    for offset in offsets[1:]:
        output.extend(f'{offset:010d} 00000 n \n'.encode())
    output.extend(f'trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode())
    return bytes(output)


def multipart(fields: dict[str, str], files: list[tuple[str, str, str, bytes]]) -> tuple[bytes, str]:
    boundary = f'----truhyre-benchmark-{time.time_ns()}'
    body = bytearray()
    for name, value in fields.items():
        body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    for field, filename, content_type, content in files:
        body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="{field}"; filename="{filename}"\r\nContent-Type: {content_type}\r\n\r\n'.encode())
        body.extend(content)
        body.extend(b'\r\n')
    body.extend(f'--{boundary}--\r\n'.encode())
    return bytes(body), f'multipart/form-data; boundary={boundary}'


def upload_batch(url: str, token: str, *, first_sequence: int, files_per_request: int) -> tuple[int, float, int]:
    files = [
        ('uploads', f'synthetic-resume-{first_sequence + index}.pdf', 'application/pdf', synthetic_pdf(first_sequence + index))
        for index in range(files_per_request)
    ]
    payload, content_type = multipart({}, files)
    request = urllib.request.Request(
        url,
        data=payload,
        headers={'Authorization': f'Bearer {token}', 'Content-Type': content_type},
        method='POST',
    )
    started = time.perf_counter()
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            result = json.loads(response.read())
            return response.status, (time.perf_counter() - started) * 1000, len(result.get('results', []))
    except urllib.error.HTTPError as error:
        return error.code, (time.perf_counter() - started) * 1000, 0
    except (OSError, ValueError):
        return 0, (time.perf_counter() - started) * 1000, 0


def main() -> int:
    parser = argparse.ArgumentParser(description='Benchmark synthetic bulk resume intake on staging only.')
    parser.add_argument('--base-url', default=os.environ.get('TRUHYRE_STAGING_BASE_URL', 'http://127.0.0.1:8000'))
    parser.add_argument('--requests', type=int, default=5)
    parser.add_argument('--concurrency', type=int, default=2)
    parser.add_argument('--files-per-request', type=int, default=5)
    parser.add_argument('--allow-staging', action='store_true', help='Required safety acknowledgement for synthetic writes.')
    args = parser.parse_args()
    if min(args.requests, args.concurrency, args.files_per_request) < 1:
        parser.error('requests, concurrency and files-per-request must be positive')
    if not args.allow_staging:
        raise SystemExit('Refusing to write synthetic candidates: rerun with --allow-staging against a disposable staging target.')

    parsed = urllib.parse.urlparse(args.base_url)
    host = (parsed.hostname or '').lower()
    if not host:
        raise SystemExit('base-url must include a hostname.')
    if host in LIVE_HOSTS or host.endswith('.theclosinggap.net') or host.endswith('.vercel.app'):
        raise SystemExit(f'Refusing live production host: {host}')
    if parsed.scheme not in {'http', 'https'}:
        raise SystemExit('base-url must use http or https.')

    username = os.environ.get('TRUHYRE_QA_ADMIN_USERNAME', 'admin')
    password = os.environ.get('TRUHYRE_QA_ADMIN_PASSWORD')
    if not password:
        raise SystemExit('Set TRUHYRE_QA_ADMIN_PASSWORD; no password is stored in this script.')
    base_url = args.base_url.rstrip('/')
    status, login = request_json(f'{base_url}/api/auth/login', method='POST', body={'username': username, 'password': password})
    if status != 200 or not login.get('token'):
        raise SystemExit(f'Login failed with HTTP {status}.')

    endpoint = f'{base_url}/api/v1/resumes/bulk'
    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        results = list(pool.map(
            lambda index: upload_batch(endpoint, login['token'], first_sequence=index * args.files_per_request, files_per_request=args.files_per_request),
            range(args.requests),
        ))
    timings = sorted(duration for _, duration, _ in results)
    successful = sum(status == 200 for status, _, _ in results)
    files_reported = sum(count for _, _, count in results)
    p95_index = max(0, min(len(timings) - 1, int(len(timings) * 0.95) - 1))
    summary = {
        'requests': len(results),
        'files_requested': args.requests * args.files_per_request,
        'files_reported': files_reported,
        'http_200': successful,
        'elapsed_ms': round((time.perf_counter() - started) * 1000, 1),
        'min_ms': round(min(timings), 1),
        'median_ms': round(statistics.median(timings), 1),
        'p95_ms': round(timings[p95_index], 1),
        'max_ms': round(max(timings), 1),
    }
    print(json.dumps(summary, sort_keys=True))
    return 0 if successful == len(results) and files_reported == summary['files_requested'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
