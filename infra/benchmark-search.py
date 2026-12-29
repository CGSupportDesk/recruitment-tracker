"""Run a read-only authenticated candidate-search benchmark.

Credentials are read from TRUHYRE_QA_ADMIN_USERNAME and
TRUHYRE_QA_ADMIN_PASSWORD. The script only performs login and GET requests;
it never creates, updates or deletes recruitment data.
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


def request_json(url: str, *, method: str = 'GET', body: dict | None = None, token: str | None = None) -> tuple[int, dict]:
    data = json.dumps(body).encode() if body is not None else None
    headers = {'Content-Type': 'application/json'} if body is not None else {}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.status, json.loads(response.read())


def main() -> int:
    parser = argparse.ArgumentParser(description='Benchmark the read-only candidate search endpoint.')
    parser.add_argument('--base-url', default=os.environ.get('TRUHYRE_QA_BASE_URL', 'https://api.theclosinggap.net'))
    parser.add_argument('--query', default='engineer')
    parser.add_argument('--no-query', action='store_true', help='Omit the query parameter and measure the default Resume Database page.')
    parser.add_argument('--requests', type=int, default=20)
    parser.add_argument('--concurrency', type=int, default=10)
    parser.add_argument('--page-size', type=int, default=10)
    args = parser.parse_args()
    if args.requests < 1 or args.concurrency < 1 or args.page_size < 1:
        parser.error('requests, concurrency and page-size must be positive')

    username = os.environ.get('TRUHYRE_QA_ADMIN_USERNAME', 'admin')
    password = os.environ.get('TRUHYRE_QA_ADMIN_PASSWORD')
    if not password:
        raise SystemExit('Set TRUHYRE_QA_ADMIN_PASSWORD; no password is stored in this script.')

    base_url = args.base_url.rstrip('/')
    status, login = request_json(
        f'{base_url}/api/auth/login',
        method='POST',
        body={'username': username, 'password': password},
    )
    if status != 200 or not login.get('token'):
        raise SystemExit(f'Login failed with HTTP {status}.')
    token = login['token']
    query_params = {'page': 1, 'page_size': args.page_size}
    if not args.no_query:
        query_params['query'] = args.query
    query = urllib.parse.urlencode(query_params)

    def one(_: int) -> tuple[int, float]:
        started = time.perf_counter()
        response_status, _ = request_json(f'{base_url}/api/v1/candidates/search?{query}', token=token)
        return response_status, (time.perf_counter() - started) * 1000

    with ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        results = list(pool.map(one, range(args.requests)))
    statuses = [status for status, _ in results]
    timings = sorted(duration for _, duration in results)
    p95_index = max(0, min(len(timings) - 1, int(len(timings) * 0.95) - 1))
    summary = {
        'requests': len(results),
        'http_200': statuses.count(200),
        'min_ms': round(min(timings), 1),
        'median_ms': round(statistics.median(timings), 1),
        'p95_ms': round(timings[p95_index], 1),
        'max_ms': round(max(timings), 1),
    }
    print(json.dumps(summary, sort_keys=True))
    return 0 if summary['http_200'] == summary['requests'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
