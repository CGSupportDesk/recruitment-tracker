"""Safely requeue complete resume profiles that still have no candidate name.

This operator utility is intentionally bounded and opt-in. The worker fills
only fields that are still empty, and filename-derived names remain flagged for
HR review by the extractor.
"""

from __future__ import annotations

import argparse
import asyncio

from sqlalchemy import func, or_, select
from sqlalchemy.orm import selectinload

from app.db import session_factory
from app.models import Candidate
from app.worker import process_resume


async def requeue(limit: int) -> int:
    async with session_factory()() as session:
        result = await session.execute(
            select(Candidate)
            .options(selectinload(Candidate.resumes))
            .where(
                or_(Candidate.full_name.is_(None), func.trim(Candidate.full_name) == ''),
                Candidate.resumes.any(),
                Candidate.extraction_status == 'complete',
            )
            .order_by(Candidate.created_at.asc())
            .limit(limit)
        )
        candidates = list(result.scalars().unique())
        for candidate in candidates:
            resume = candidate.resumes[0]
            candidate.extraction_status = 'queued'
            process_resume.delay(str(candidate.id), resume.storage_key)
        await session.commit()
    return len(candidates)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--limit', type=int, default=100)
    parser.add_argument('--confirm', action='store_true', help='Required to enqueue any work.')
    args = parser.parse_args()
    if args.limit < 1 or args.limit > 500:
        raise SystemExit('--limit must be between 1 and 500.')
    if not args.confirm:
        raise SystemExit('Refusing to enqueue work without --confirm.')
    count = asyncio.run(requeue(args.limit))
    print(f'requeued={count}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
