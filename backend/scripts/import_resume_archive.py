"""Resumable, bounded import of a resume archive into the Oracle API.

The API performs the normal validation, private-volume write and background
profile extraction. This client only scans the source, removes exact duplicate
files, and records per-file results so an interrupted import can safely resume.
"""

from __future__ import annotations

import argparse
import asyncio
from contextlib import ExitStack
import hashlib
import json
import mimetypes
import os
from pathlib import Path
from typing import Any

import httpx

try:
    from load_search import validate_benchmark_target
except ImportError:
    from backend.scripts.load_search import validate_benchmark_target

ALLOWED_EXTENSIONS = {'.pdf', '.docx'}
DEFAULT_BATCH_SIZE = 10
MAX_BATCH_SIZE = 25
MAX_BATCH_BYTES = 250 * 1024 * 1024
CHUNK_SIZE = 1024 * 1024


def scan_archive(directory: Path) -> tuple[list[tuple[Path, str, int]], int, int]:
    """Return unique supported files, source count and exact duplicate count."""
    if not directory.is_dir():
        raise ValueError(f'Resume archive does not exist: {directory}')
    files = sorted(
        path for path in directory.rglob('*')
        if path.is_file() and path.suffix.lower() in ALLOWED_EXTENSIONS
    )
    if not files:
        raise ValueError('Resume archive contains no PDF or DOCX files.')
    unique: list[tuple[Path, str, int]] = []
    seen: set[str] = set()
    duplicate_count = 0
    for path in files:
        digest = hashlib.sha256()
        size = 0
        with path.open('rb') as source:
            while chunk := source.read(CHUNK_SIZE):
                digest.update(chunk)
                size += len(chunk)
        fingerprint = digest.hexdigest()
        if fingerprint in seen:
            duplicate_count += 1
            continue
        seen.add(fingerprint)
        unique.append((path, fingerprint, size))
    return unique, len(files), duplicate_count


def read_checkpoint(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {'completed': {}}
    try:
        payload = json.loads(path.read_text(encoding='utf-8'))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f'Unable to read checkpoint {path}: {exc}') from exc
    completed = payload.get('completed') if isinstance(payload, dict) else None
    if not isinstance(completed, dict):
        raise ValueError(f'Checkpoint {path} has an invalid completed map.')
    return {'completed': completed}


def write_checkpoint(path: Path, checkpoint: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(checkpoint, indent=2, sort_keys=True), encoding='utf-8')
    temporary.replace(path)


def chunked(items: list[tuple[Path, str, int]], size: int) -> list[list[tuple[Path, str, int]]]:
    batches: list[list[tuple[Path, str, int]]] = []
    current: list[tuple[Path, str, int]] = []
    current_bytes = 0
    for item in items:
        if current and (len(current) >= size or current_bytes + item[2] > MAX_BATCH_BYTES):
            batches.append(current)
            current = []
            current_bytes = 0
        current.append(item)
        current_bytes += item[2]
    if current:
        batches.append(current)
    return batches


async def upload_batch(client: httpx.AsyncClient, batch: list[tuple[Path, str, int]]) -> list[dict[str, Any]]:
    # Keep file contents on disk while httpx streams the multipart request. A
    # batch is capped by bytes, but reading the whole batch would still create
    # a large transient RAM spike on the small Oracle VM.
    with ExitStack() as files:
        payload = []
        for path, _, _ in batch:
            mime = mimetypes.types_map.get(path.suffix.lower(), 'application/octet-stream')
            payload.append(('uploads', (path.name, files.enter_context(path.open('rb')), mime)))
        response = await client.post('/api/v1/resumes/bulk', files=payload)
        response.raise_for_status()
        body = response.json()
        results = body.get('results')
        if not isinstance(results, list) or len(results) != len(batch):
            raise ValueError('Oracle API returned an invalid bulk result count.')
        return results


async def import_archive(
    base_url: str,
    token: str,
    files: list[tuple[Path, str, int]],
    checkpoint_path: Path,
    batch_size: int,
    shard_index: int = 0,
    shard_count: int = 1,
) -> tuple[int, int]:
    checkpoint = read_checkpoint(checkpoint_path)
    completed = checkpoint['completed']
    pending = [item for item in files if item[1] not in completed]
    if shard_count > 1:
        pending = pending[shard_index::shard_count]
    skipped = len(files) - len(pending)
    failures = 0
    headers = {'Authorization': f'Bearer {token}'}
    limits = httpx.Limits(max_connections=1, max_keepalive_connections=1)
    async with httpx.AsyncClient(base_url=base_url, headers=headers, timeout=180, limits=limits) as client:
        for batch_number, batch in enumerate(chunked(pending, batch_size), start=1):
            try:
                results = await upload_batch(client, batch)
            except Exception as exc:
                failures += len(batch)
                print(f'ERROR batch={batch_number} files={len(batch)}: {exc}')
                continue
            for item, result in zip(batch, results):
                path, fingerprint, size = item
                if isinstance(result, dict) and not result.get('error'):
                    completed[fingerprint] = {
                        'filename': path.name,
                        'size_bytes': size,
                        'candidate_id': result.get('candidate_id'),
                        'duplicate': bool(result.get('duplicate')),
                    }
                else:
                    failures += 1
                    print(f"ERROR file={path}: {result.get('error', 'unknown API error')}")
            write_checkpoint(checkpoint_path, checkpoint)
            print(f'uploaded={len(completed)} pending={max(0, len(files) - len(completed))} skipped_checkpoint={skipped}')
    return len(completed), failures


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--checkpoint', type=Path, default=Path('.truhyre-resume-import.json'))
    parser.add_argument('--batch-size', type=int, default=DEFAULT_BATCH_SIZE)
    parser.add_argument('--shard-index', type=int, default=0, help='Zero-based shard number for safe parallel imports.')
    parser.add_argument('--shard-count', type=int, default=1, help='Number of independent shards to process in parallel.')
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--upload', action='store_true', help='Required to perform any upload; default is validation only.')
    args = parser.parse_args()
    if not 1 <= args.batch_size <= MAX_BATCH_SIZE:
        raise SystemExit(f'--batch-size must be between 1 and {MAX_BATCH_SIZE}.')
    if args.shard_count < 1 or not 0 <= args.shard_index < args.shard_count:
        raise SystemExit('--shard-index must be within the range 0..shard-count-1.')
    try:
        files, source_count, duplicates = scan_archive(args.directory.resolve())
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    total_bytes = sum(size for _, _, size in files)
    print(f'source_files={source_count} unique_supported_files={len(files)} exact_duplicates={duplicates} bytes={total_bytes}')
    if args.dry_run or not args.upload:
        print('PASS: validation only; no files were uploaded.')
        return 0
    base_url = os.environ.get('API_BASE_URL')
    token = os.environ.get('API_TOKEN')
    if not base_url or not token:
        raise SystemExit('Set API_BASE_URL and API_TOKEN explicitly before using --upload.')
    try:
        base_url = validate_benchmark_target(base_url, os.environ.get('ALLOW_NONSTAGING_BENCHMARK') == '1')
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    imported, failures = asyncio.run(import_archive(
        base_url,
        token,
        files,
        args.checkpoint.resolve(),
        args.batch_size,
        args.shard_index,
        args.shard_count,
    ))
    print(f'completed={imported} failures={failures}')
    return 1 if failures else 0


if __name__ == '__main__':
    raise SystemExit(main())
