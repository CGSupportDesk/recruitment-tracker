from fastapi import FastAPI
from fastapi import Response
from fastapi.testclient import TestClient

from backend.app.middleware import JsonCompressionMiddleware


def _app() -> FastAPI:
    app = FastAPI()
    app.add_middleware(JsonCompressionMiddleware, minimum_size=10)

    @app.get('/json')
    async def json_payload() -> dict[str, str]:
        return {'payload': 'x' * 100}

    @app.get('/binary')
    async def binary_payload() -> Response:
        return Response(content=b'x' * 100, media_type='application/pdf')

    return app


def test_large_json_is_gzip_compressed_and_varied():
    response = TestClient(_app()).get('/json', headers={'Accept-Encoding': 'gzip'})

    assert response.status_code == 200
    assert response.headers['content-encoding'] == 'gzip'
    assert response.headers['vary'] == 'Accept-Encoding'
    # httpx transparently decodes the response body while retaining the
    # Content-Encoding header for the client contract.
    assert response.content == b'{"payload":"' + b'x' * 100 + b'"}'


def test_non_json_response_is_not_compressed():
    response = TestClient(_app()).get('/binary', headers={'Accept-Encoding': 'gzip'})

    assert response.status_code == 200
    assert 'content-encoding' not in response.headers
