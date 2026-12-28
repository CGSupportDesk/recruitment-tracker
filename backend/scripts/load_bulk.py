"""Bounded bulk-resume intake check for an approved staging Oracle API."""

import argparse
import asyncio
import mimetypes
import os
from pathlib import Path

import httpx

try:
    from load_search import validate_benchmark_target
except ImportError:
    from backend.scripts.load_search import validate_benchmark_target

ALLOWED_EXTENSIONS = {'.pdf', '.docx'}
MAX_FILES = 25
MAX_TOTAL_BYTES = 250 * 1024 * 1024


def collect_files(directory: Path, max_files: int = MAX_FILES, max_total_bytes: int = MAX_TOTAL_BYTES) -> list[Path]:
    if not directory.is_dir():
        raise ValueError(f'Bulk resume directory does not exist: {directory}')
    files = sorted(path for path in directory.rglob('*') if path.is_file() and path.suffix.lower() in ALLOWED_EXTENSIONS)
    if not files:
        raise ValueError('Bulk resume directory contains no PDF or DOCX files.')
    if len(files) > max_files:
        raise ValueError(f'Bulk intake is limited to {max_files} files per check.')
    total_bytes = sum(path.stat().st_size for path in files)
    if total_bytes > max_total_bytes:
        raise ValueError(f'Bulk intake is limited to {max_total_bytes} total bytes per check.')
    return files


async def send_bulk(base_url: str, token: str, files: list[Path]) -> dict:
    payload = []
    for path in files:
        content_type = mimetypes.types_map.get(path.suffix.lower(), 'application/octet-stream')
        payload.append(('uploads', (path.name, path.read_bytes(), content_type)))
    async with httpx.AsyncClient(base_url=base_url, headers={'Authorization': f'Bearer {token}'}, timeout=120) as client:
        response = await client.post('/api/v1/resumes/bulk', files=payload)
        response.raise_for_status()
        return response.json()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--dry-run', action='store_true', help='Validate files and target without uploading.')
    args = parser.parse_args()
    try:
        files = collect_files(args.directory)
        print(f'validated_files={len(files)} total_bytes={sum(path.stat().st_size for path in files)}')
        if args.dry_run:
            print('PASS: dry-run validation completed; no files were uploaded.')
            return 0
        base_url = os.environ.get('API_BASE_URL')
        if not base_url:
            raise ValueError('Set API_BASE_URL explicitly for an approved staging environment.')
        base_url = validate_benchmark_target(base_url, os.environ.get('ALLOW_NONSTAGING_BENCHMARK') == '1')
        token = os.environ.get('API_TOKEN')
        if not args.dry_run and not token:
            raise ValueError('Set API_TOKEN explicitly for an approved staging environment.')
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    result = asyncio.run(send_bulk(base_url, token, files))
    errors = [item for item in result.get('results', []) if 'error' in item]
    print(f'results={len(result.get("results", []))} failures={len(errors)}')
    if errors:
        print('FAIL: one or more bulk files were rejected.')
        return 1
    print('PASS: all bulk files were accepted by the staging API.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
