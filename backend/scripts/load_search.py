"""Bounded candidate-search benchmark for a staging Oracle API.

The script never chooses a production URL implicitly. Set API_BASE_URL and
API_TOKEN explicitly, then run it only against an approved test environment.
"""

import argparse
import asyncio
import os
import statistics
import time
from urllib.parse import urlparse

import httpx


def validate_benchmark_target(base_url: str, allow_nonstaging: bool = False) -> str:
    parsed = urlparse(base_url)
    host = (parsed.hostname or '').lower()
    if parsed.scheme not in {'http', 'https'} or not host:
        raise ValueError('API_BASE_URL must be an absolute HTTP(S) URL.')
    local = host in {'localhost', '127.0.0.1', '::1'}
    if not local and 'staging' not in host and not allow_nonstaging:
        raise ValueError('Refusing a non-staging benchmark target; set ALLOW_NONSTAGING_BENCHMARK=1 only with explicit approval.')
    return base_url.rstrip('/')


async def run_request(client: httpx.AsyncClient, semaphore: asyncio.Semaphore, query: str) -> tuple[float, int]:
    async with semaphore:
        started = time.perf_counter()
        response = await client.get('/api/v1/candidates/search', params={'query': query, 'page': 1, 'page_size': 25})
        elapsed_ms = (time.perf_counter() - started) * 1000
        response.raise_for_status()
        return elapsed_ms, response.status_code


async def benchmark(base_url: str, token: str, query: str, requests: int, concurrency: int) -> list[tuple[float, int]]:
    headers = {'Authorization': f'Bearer {token}'}
    limits = httpx.Limits(max_connections=concurrency, max_keepalive_connections=concurrency)
    async with httpx.AsyncClient(base_url=base_url.rstrip('/'), headers=headers, timeout=30, limits=limits) as client:
        semaphore = asyncio.Semaphore(concurrency)
        return await asyncio.gather(*(run_request(client, semaphore, query) for _ in range(requests)))


def percentile(values: list[float], fraction: float) -> float:
    ordered = sorted(values)
    index = min(len(ordered) - 1, round((len(ordered) - 1) * fraction))
    return ordered[index]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--query', default='engineer')
    parser.add_argument('--requests', type=int, default=100)
    parser.add_argument('--concurrency', type=int, default=10)
    parser.add_argument('--target-p95-ms', type=float, default=500)
    args = parser.parse_args()
    base_url = os.environ.get('API_BASE_URL')
    token = os.environ.get('API_TOKEN')
    if not base_url or not token:
        raise SystemExit('Set API_BASE_URL and API_TOKEN explicitly for an approved staging environment.')
    try:
        base_url = validate_benchmark_target(base_url, os.environ.get('ALLOW_NONSTAGING_BENCHMARK') == '1')
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    if args.requests < 1 or args.concurrency < 1 or args.concurrency > args.requests:
        raise SystemExit('requests must be >= 1 and concurrency must be between 1 and requests.')
    results = asyncio.run(benchmark(base_url, token, args.query, args.requests, args.concurrency))
    latencies = [elapsed for elapsed, _ in results]
    statuses: dict[int, int] = {}
    for _, status in results:
        statuses[status] = statuses.get(status, 0) + 1
    p95 = percentile(latencies, 0.95)
    print(f'requests={len(results)} concurrency={args.concurrency} statuses={statuses}')
    print(f'p50_ms={statistics.median(latencies):.1f} p95_ms={p95:.1f} max_ms={max(latencies):.1f} target_p95_ms={args.target_p95_ms:.1f}')
    if p95 > args.target_p95_ms:
        print('FAIL: p95 search latency exceeded the target.')
        return 1
    print('PASS: p95 search latency is within the target.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
