from pathlib import Path

from backend.scripts.import_resume_archive import read_checkpoint, scan_archive, write_checkpoint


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
