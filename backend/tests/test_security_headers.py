import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def test_vercel_headers_keep_transport_and_browser_hardening():
    config = json.loads((ROOT / 'vercel.json').read_text(encoding='utf-8'))
    headers = {item['key']: item['value'] for item in config['headers'][0]['headers']}

    assert headers['Strict-Transport-Security'] == 'max-age=31536000; includeSubDomains'
    assert headers['X-Frame-Options'] == 'DENY'
    assert "object-src 'none'" in headers['Content-Security-Policy']
    assert "connect-src 'self' blob: https://api.theclosinggap.net https://truhyre.theclosinggap.net" in headers['Content-Security-Policy']


def test_caddy_proxy_keeps_hsts_and_clickjacking_protection():
    caddyfile = (ROOT / 'infra' / 'Caddyfile').read_text(encoding='utf-8')

    assert 'Strict-Transport-Security "max-age=31536000; includeSubDomains"' in caddyfile
    assert 'X-Frame-Options DENY' in caddyfile
