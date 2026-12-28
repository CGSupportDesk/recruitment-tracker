import hashlib
import os
import io
import shutil
import zipfile
from pathlib import Path
from uuid import UUID

from fastapi import UploadFile

from ..config import get_settings

ALLOWED_EXTENSIONS = {'.pdf', '.docx'}
ALLOWED_MIME_TYPES = {'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}


class ResumeStorageCapacityError(ValueError):
    """Raised before a write when the configured resume volume is too full."""


def validate_filename(filename: str, content_type: str | None) -> str:
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS or content_type not in ALLOWED_MIME_TYPES:
        raise ValueError('Only PDF and DOCX resumes are supported.')
    return extension


def validate_resume_content(content: bytes, extension: str) -> None:
    """Reject files whose bytes do not match the declared resume format."""
    if extension == '.pdf' and not content.startswith(b'%PDF-'):
        raise ValueError('The uploaded file is not a valid PDF.')
    if extension == '.docx':
        try:
            with zipfile.ZipFile(io.BytesIO(content)) as archive:
                names = set(archive.namelist())
                if '[Content_Types].xml' not in names or 'word/document.xml' not in names:
                    raise ValueError
        except (OSError, ValueError, zipfile.BadZipFile) as exc:
            raise ValueError('The uploaded file is not a valid DOCX document.') from exc


async def save_resume(upload: UploadFile, candidate_id: UUID) -> tuple[str, str, int, str]:
    filename = upload.filename or 'resume'
    extension = validate_filename(filename, upload.content_type)
    settings = get_settings()
    root = Path(settings.resume_storage_root).resolve()
    root.mkdir(parents=True, exist_ok=True)
    minimum_free_bytes = int(getattr(settings, 'min_resume_free_bytes', 0) or 0)
    if minimum_free_bytes > 0:
        try:
            available_bytes = shutil.disk_usage(root).free
        except OSError as exc:
            raise ResumeStorageCapacityError('Resume storage is unavailable.') from exc
        if available_bytes < minimum_free_bytes:
            raise ResumeStorageCapacityError('Resume storage is below the configured free-space safety threshold.')
    directory = (root / str(candidate_id)).resolve()
    if root not in directory.parents:
        raise ValueError('Invalid resume storage path.')
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / f'original{extension}'
    digest = hashlib.sha256()
    size = 0
    try:
        with path.open('wb') as destination:
            while chunk := await upload.read(1024 * 1024):
                size += len(chunk)
                if size > settings.max_resume_bytes:
                    raise ValueError('Resume exceeds the configured size limit.')
                digest.update(chunk)
                destination.write(chunk)
    except Exception:
        path.unlink(missing_ok=True)
        try:
            directory.rmdir()
        except OSError:
            # Keep the directory if another artifact was written concurrently.
            pass
        raise
    return str(path.relative_to(root)), digest.hexdigest(), size, upload.content_type or 'application/octet-stream'


def remove_saved_resume(storage_key: str) -> None:
    """Remove a resume artifact only when its resolved path stays under storage root."""
    root = Path(get_settings().resume_storage_root).resolve()
    path = (root / storage_key).resolve()
    if root not in path.parents:
        raise ValueError('Invalid resume storage path.')
    path.unlink(missing_ok=True)
    if path.parent != root:
        try:
            path.parent.rmdir()
        except OSError:
            pass
