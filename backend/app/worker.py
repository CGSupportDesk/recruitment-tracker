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
from .services.extractor import build_profile, extract_text

logger = logging.getLogger(__name__)

celery_app = Celery('truhyre', broker=get_settings().redis_url, backend=get_settings().redis_url)


@celery_app.task(name='truhyre.process_resume')
def process_resume(candidate_id: str, storage_key: str) -> None:
    asyncio.run(_process_resume(UUID(candidate_id), storage_key))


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
            profile = build_profile(extract_text(path))
            candidate.full_name = candidate.full_name or profile.full_name
            candidate.email = candidate.email or profile.email
            candidate.email_normalized = (candidate.email or '').strip().lower() or None
            candidate.phone = candidate.phone or profile.phone
            candidate.phone_normalized = ''.join(char for char in (candidate.phone or '') if char.isdigit()) or None
            duplicate_filters = []
            if candidate.email_normalized:
                duplicate_filters.append(Candidate.email_normalized == candidate.email_normalized)
            if candidate.phone_normalized:
                duplicate_filters.append(Candidate.phone_normalized == candidate.phone_normalized)
            duplicate = await session.scalar(select(Candidate).where(Candidate.id != candidate.id, or_(*duplicate_filters)).limit(1)) if duplicate_filters else None
            candidate.location = candidate.location or profile.location
            candidate.skills = candidate.skills or profile.skills
            candidate.experience_years = candidate.experience_years or profile.experience_years
            candidate.job_titles = candidate.job_titles or profile.job_titles
            candidate.previous_companies = candidate.previous_companies or profile.previous_companies
            candidate.education = candidate.education or profile.education
            candidate.certifications = candidate.certifications or profile.certifications
            candidate.keywords = candidate.keywords or profile.keywords
            candidate.extracted_text = profile.extracted_text
            warnings = list(profile.warnings)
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
            payload=json.dumps({
                'status': candidate.extraction_status,
                'review_required': candidate.extraction_review_required,
            }),
        ))
        await session.commit()
