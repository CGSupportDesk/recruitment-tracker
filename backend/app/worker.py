import asyncio
import json
import logging
from pathlib import Path
from uuid import UUID

from celery import Celery
from sqlalchemy import or_, select

from .config import get_settings
from .db import session_factory
from .models import Candidate, CandidateEvent, Resume
from .services.extractor import _is_name_candidate, build_profile, extract_text, is_displayable_candidate_name, is_plausible_phone
from .services.search_cache import invalidate_candidate_search_cache

logger = logging.getLogger(__name__)


def _bounded(value: str | None, maximum: int) -> str | None:
    if value is None:
        return None
    value = value.replace('\x00', '').strip()
    return value[:maximum] if value else None


def _clean_text(value: str | None) -> str | None:
    if value is None:
        return None
    return value.replace('\x00', '')

celery_app = Celery('truhyre', broker=get_settings().redis_url, backend=get_settings().redis_url)
_worker_loop: asyncio.AbstractEventLoop | None = None


@celery_app.task(name='truhyre.process_resume')
def process_resume(candidate_id: str, storage_key: str) -> None:
    # Celery invokes synchronous task functions repeatedly in one process.
    # Reusing one loop keeps SQLAlchemy's asyncpg pool bound to the same loop;
    # asyncio.run() per task eventually raises "Future attached to a different
    # loop" and leaves later resumes stuck in processing.
    global _worker_loop
    if _worker_loop is None or _worker_loop.is_closed():
        _worker_loop = asyncio.new_event_loop()
        asyncio.set_event_loop(_worker_loop)
    _worker_loop.run_until_complete(_process_resume(UUID(candidate_id), storage_key))


async def _process_resume(candidate_id: UUID, storage_key: str) -> None:
    async with session_factory()() as session:
        candidate = await session.get(Candidate, candidate_id)
        if candidate is None:
            return
        candidate.extraction_status = 'processing'
        await session.commit()
        try:
            root = Path(get_settings().resume_storage_root).resolve()
            path = (root / storage_key).resolve()
            if root not in path.parents or not path.is_file():
                raise OSError('Resume file not found.')
            resume = await session.scalar(
                select(Resume)
                .where(Resume.candidate_id == candidate.id, Resume.storage_key == storage_key)
                .limit(1)
            )
            source_filename = getattr(resume, 'original_filename', None) or path.name
            profile = build_profile(extract_text(path), source_filename)
            # Preserve a reviewed/plausible name, but repair legacy extraction
            # artifacts such as addresses, job headings or icon-font text. If a
            # fresh extraction provides a cautious name candidate, use it;
            # otherwise clear the unreliable stored value so the UI cannot
            # present an icon glyph or heading as a candidate identity. This is
            # intentionally stricter than a truthiness check and never replaces
            # a human-readable name with an inferred value.
            invalid_stored_name = bool(candidate.full_name and not _is_name_candidate(candidate.full_name))
            filename_inferred_name = any('inferred from resume filename' in warning.lower() for warning in profile.warnings)
            extracted_name = profile.full_name if (
                _is_name_candidate(profile.full_name)
                or (filename_inferred_name and is_displayable_candidate_name(profile.full_name, allow_role_terms=True))
            ) else None
            # New uploads start with no name. The previous conditional only
            # repaired an invalid legacy value, leaving every valid extraction
            # with a missing stored name. Populate empty profiles from the
            # cautious extractor result as well; filename-inferred names remain
            # explicitly marked for HR review by the profile warnings.
            if not candidate.full_name or invalid_stored_name:
                candidate.full_name = extracted_name
            candidate.email = candidate.email or profile.email
            candidate.email_normalized = (candidate.email or '').strip().lower() or None
            if not is_plausible_phone(candidate.phone):
                candidate.phone = None
            candidate.phone = candidate.phone or profile.phone
            candidate.phone_normalized = ''.join(char for char in (candidate.phone or '') if char.isdigit()) or None
            duplicate_filters = []
            if candidate.email_normalized:
                duplicate_filters.append(Candidate.email_normalized == candidate.email_normalized)
            if candidate.phone_normalized:
                duplicate_filters.append(Candidate.phone_normalized == candidate.phone_normalized)
            duplicate = await session.scalar(select(Candidate).where(Candidate.id != candidate.id, or_(*duplicate_filters)).limit(1)) if duplicate_filters else None
            candidate.location = _bounded(candidate.location or profile.location, 255)
            candidate.skills = candidate.skills or _clean_text(profile.skills)
            extracted_experience = profile.experience_years if profile.experience_years is not None and 0 <= profile.experience_years <= 80 else None
            candidate.experience_years = candidate.experience_years or extracted_experience
            candidate.job_titles = candidate.job_titles or _clean_text(profile.job_titles)
            candidate.previous_companies = candidate.previous_companies or _clean_text(profile.previous_companies)
            candidate.education = candidate.education or _clean_text(profile.education)
            candidate.certifications = candidate.certifications or _clean_text(profile.certifications)
            candidate.keywords = candidate.keywords or _clean_text(profile.keywords)
            candidate.extracted_text = _clean_text(profile.extracted_text) or ''
            warnings = list(profile.warnings)
            if invalid_stored_name:
                warnings.append('Stored candidate name was not reliable and was cleared for HR review.')
            if duplicate:
                warnings.append(f'Possible duplicate candidate: {duplicate.id}')
            candidate.extraction_warnings = json.dumps(warnings)
            candidate.extraction_review_required = bool(warnings)
            candidate.extraction_status = 'complete'
        except (OSError, ValueError) as exc:
            candidate.extraction_status = 'failed'
            candidate.extraction_review_required = True
            candidate.extraction_warnings = json.dumps([str(exc)])
        except Exception:
            logger.exception('Unexpected resume extraction failure for candidate %s', candidate_id)
            candidate.extraction_status = 'failed'
            candidate.extraction_review_required = True
            candidate.extraction_warnings = json.dumps(['Resume extraction failed unexpectedly; HR review is required.'])
        session.add(CandidateEvent(
            candidate_id=candidate.id,
            event_type=f'resume.extraction_{candidate.extraction_status}',
            payload={
                'status': candidate.extraction_status,
                'review_required': candidate.extraction_review_required,
            },
        ))
        await session.commit()
        invalidate_candidate_search_cache()
