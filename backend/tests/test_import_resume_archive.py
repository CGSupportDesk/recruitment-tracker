from pathlib import Path

import asyncio

from backend.scripts.import_resume_archive import read_checkpoint, scan_archive, upload_batch, write_checkpoint


def test_scan_archive_is_recursive_and_deduplicates_exact_files(tmp_path: Path):
    (tmp_path / 'one.pdf').write_bytes(b'%PDF-1.7 same')
    nested = tmp_path / 'nested'
    nested.mkdir()
    (nested / 'two.docx').write_bytes(b'docx')
    (nested / 'duplicate.pdf').write_bytes(b'%PDF-1.7 same')
    (tmp_path / 'ignore.txt').write_text('ignore', encoding='utf-8')

    files, source_count, duplicate_count = scan_archive(tmp_path)

    assert source_count == 3
    assert duplicate_count == 1
    assert {path.name for path, _, _ in files} == {'duplicate.pdf', 'two.docx'}


def test_checkpoint_is_written_atomically_and_read_back(tmp_path: Path):
    checkpoint = tmp_path / 'state.json'
    payload = {'completed': {'fingerprint': {'candidate_id': 'candidate-1'}}}

    write_checkpoint(checkpoint, payload)

    assert read_checkpoint(checkpoint) == payload
    assert not checkpoint.with_suffix('.json.tmp').exists()


def test_upload_batch_streams_files_and_closes_handles(tmp_path: Path):
    resume = tmp_path / 'resume.pdf'
    resume.write_bytes(b'%PDF-1.7 streamed')
    observed = {}

    class Response:
        def raise_for_status(self):
            return None

        def json(self):
            return {'results': [{'candidate_id': 'candidate-1'}]}

    class Client:
        async def post(self, _path, *, files):
            observed['closed_during_request'] = files[0][1][1].closed
            observed['content'] = files[0][1][1].read()
            return Response()

    result = asyncio.run(upload_batch(Client(), [(resume, 'fingerprint', resume.stat().st_size)]))

    assert result == [{'candidate_id': 'candidate-1'}]
    assert observed == {'closed_during_request': False, 'content': b'%PDF-1.7 streamed'}
