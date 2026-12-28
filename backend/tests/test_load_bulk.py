from pathlib import Path

import pytest

from backend.scripts import load_bulk
from backend.scripts.load_bulk import collect_files


def test_collect_files_limits_input_to_supported_resume_types(tmp_path):
    (tmp_path / 'candidate.pdf').write_bytes(b'pdf')
    (tmp_path / 'candidate.docx').write_bytes(b'docx')
    (tmp_path / 'notes.txt').write_text('ignore', encoding='utf-8')

    assert [path.name for path in collect_files(tmp_path)] == ['candidate.docx', 'candidate.pdf']


def test_collect_files_scans_nested_resume_folders(tmp_path):
    nested = tmp_path / 'resume archive'
    nested.mkdir()
    (nested / 'candidate.pdf').write_bytes(b'pdf')

    assert [path.name for path in collect_files(tmp_path)] == ['candidate.pdf']


def test_collect_files_rejects_more_than_the_bounded_batch(tmp_path):
    for index in range(3):
        (tmp_path / f'candidate-{index}.pdf').write_bytes(b'pdf')

    with pytest.raises(ValueError, match='limited to 2'):
        collect_files(tmp_path, max_files=2)


def test_collect_files_rejects_oversized_total(tmp_path):
    (tmp_path / 'candidate.pdf').write_bytes(b'0123456789')

    with pytest.raises(ValueError, match='total bytes'):
        collect_files(tmp_path, max_total_bytes=5)


def test_dry_run_does_not_require_api_credentials(tmp_path, monkeypatch, capsys):
    (tmp_path / 'candidate.pdf').write_bytes(b'pdf')
    monkeypatch.delenv('API_BASE_URL', raising=False)
    monkeypatch.delenv('API_TOKEN', raising=False)
    monkeypatch.setattr('sys.argv', ['load_bulk.py', str(tmp_path), '--dry-run'])

    assert load_bulk.main() == 0
    assert 'no files were uploaded' in capsys.readouterr().out
