import io
import tarfile

import pytest

from infra.verify_resume_archive import validate_archive


def make_archive(path, member: tarfile.TarInfo) -> None:
    with tarfile.open(path, mode='w:gz') as archive:
        archive.addfile(member, io.BytesIO(b'content') if member.isfile() else None)


def test_resume_archive_allows_regular_files_and_directories(tmp_path):
    archive_path = tmp_path / 'safe.tar.gz'
    with tarfile.open(archive_path, mode='w:gz') as archive:
        directory = tarfile.TarInfo('candidate')
        directory.type = tarfile.DIRTYPE
        archive.addfile(directory)
        resume = tarfile.TarInfo('candidate/resume.pdf')
        resume.size = 7
        archive.addfile(resume, io.BytesIO(b'content'))

    validate_archive(str(archive_path))


@pytest.mark.parametrize('member_name, member_type', [
    ('../outside.pdf', tarfile.REGTYPE),
    ('candidate/link.pdf', tarfile.SYMTYPE),
    ('candidate/pipe', tarfile.FIFOTYPE),
])
def test_resume_archive_rejects_unsafe_members(tmp_path, member_name, member_type):
    archive_path = tmp_path / 'unsafe.tar.gz'
    member = tarfile.TarInfo(member_name)
    member.type = member_type
    with pytest.raises(ValueError, match='Unsafe archive member'):
        make_archive(archive_path, member)
        validate_archive(str(archive_path))
