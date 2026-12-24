"""Requeue resumes left queued or processing after a worker failure.

The worker marks a candidate as processing before extraction. This bounded
operator utility requeues only queued/processing records; completed records
are never duplicated.
"""

from __future__ import annotations

import asyncio

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db import session_factory
from app.models import Candidate
from app.worker import process_resume


async def main() -> int:
    async with session_factory()() as session:
        result = await session.execute(
            select(Candidate)
            .options(selectinload(Candidate.resumes))
            .where(Candidate.extraction_status.in_(['queued', 'processing']))
        )
        candidates = list(result.scalars().unique())
        requeued = 0
        for candidate in candidates:
            for resume in candidate.resumes[:1]:
                candidate.extraction_status = 'queued'
                process_resume.delay(str(candidate.id), resume.storage_key)
                requeued += 1
        await session.commit()
    print(f'requeued={requeued}')
    return 0


if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
