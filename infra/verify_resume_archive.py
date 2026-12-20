"""Validate private resume archive members before any restore extraction."""

from pathlib import PurePosixPath
import sys
import tarfile


def validate_archive(archive_path: str) -> None:
    with tarfile.open(archive_path, mode='r:gz') as archive:
        for member in archive.getmembers():
            parts = PurePosixPath(member.name).parts
            unsafe_path = member.name.startswith('/') or '..' in parts
            unsafe_type = not (member.isfile() or member.isdir()) or member.issym() or member.islnk()
            if unsafe_path or unsafe_type:
                raise ValueError(f'Unsafe archive member: {member.name}')


def main() -> int:
    if len(sys.argv) != 2:
        print('Usage: verify_resume_archive.py /path/to/resumes.tar.gz', file=sys.stderr)
        return 2
    try:
        validate_archive(sys.argv[1])
    except (OSError, tarfile.TarError, ValueError) as exc:
        print(str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
