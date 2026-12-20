import asyncio
from types import SimpleNamespace
from uuid import UUID

import pytest

from backend.app.services import storage


class Upload:
    filename = 'resume.pdf'
    content_type = 'application/pdf'

    def __init__(self, chunks):
        self.chunks = iter(chunks)

    async def read(self, _size):
        chunk = next(self.chunks)
        if isinstance(chunk, Exception):
            raise chunk
        return chunk


def test_oversized_resume_removes_partial_file(monkeypatch, tmp_path):
    monkeypatch.setattr(storage, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path), max_resume_bytes=4))

    with pytest.raises(ValueError, match='size limit'):
        asyncio.run(storage.save_resume(Upload([b'%PDF', b'-1.7']), UUID('00000000-0000-0000-0000-000000000001')))

    assert list(tmp_path.rglob('*')) == []


def test_read_failure_removes_partial_file(monkeypatch, tmp_path):
    monkeypatch.setattr(storage, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path), max_resume_bytes=100))

    with pytest.raises(OSError, match='stream failed'):
        asyncio.run(storage.save_resume(Upload([b'%PDF', OSError('stream failed')]), UUID('00000000-0000-0000-0000-000000000002')))

    assert list(tmp_path.rglob('*')) == []


def test_remove_saved_resume_rejects_paths_outside_storage(monkeypatch, tmp_path):
    monkeypatch.setattr(storage, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path), max_resume_bytes=100))

    with pytest.raises(ValueError, match='Invalid resume storage path'):
        storage.remove_saved_resume('../outside.pdf')
