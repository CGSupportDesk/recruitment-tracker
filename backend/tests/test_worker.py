import asyncio
import os
from uuid import UUID

os.environ.setdefault('DATABASE_URL', 'postgresql+asyncpg://test:test@localhost/test')
os.environ.setdefault('JWT_SECRET', 'test-secret-with-at-least-32-characters')

from backend.app.models import Candidate
from backend.app.services.extractor import ExtractedProfile
from backend.app import worker


class FakeSession:
    def __init__(self, candidate):
        self.candidate = candidate
        self.commits = 0

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return None

    async def get(self, _model, _candidate_id):
        return self.candidate

    async def commit(self):
        self.commits += 1


class SuccessfulSession(FakeSession):
    def __init__(self, candidate):
        super().__init__(candidate)
        self.duplicate_statement = None

    async def scalar(self, statement):
        self.duplicate_statement = statement
        return None


class FakeSessionFactory:
    def __init__(self, session):
        self.session = session

    def __call__(self):
        return lambda: self.session


def test_unexpected_resume_extraction_failure_marks_candidate_for_review(monkeypatch):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000001')
    session = FakeSession(candidate)

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'resume text')

    def fail_build_profile(_text):
        raise RuntimeError('parser regression')

    monkeypatch.setattr(worker, 'build_profile', fail_build_profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.extraction_status == 'failed'
    assert candidate.extraction_review_required is True
    assert candidate.extraction_warnings == '["Resume extraction failed unexpectedly; HR review is required."]'
    assert session.commits == 2


def test_single_extracted_identifier_does_not_compare_missing_identity_fields(monkeypatch):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000002')
    session = SuccessfulSession(candidate)
    profile = ExtractedProfile(
        full_name='Candidate', email='candidate@example.com', phone=None, location=None, skills=None,
        experience_years=None, job_titles=None, previous_companies=None, education=None,
        certifications=None, keywords=None, extracted_text='Candidate candidate@example.com', warnings=[],
    )

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'resume text')
    monkeypatch.setattr(worker, 'build_profile', lambda _text: profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.extraction_status == 'complete'
    assert candidate.email_normalized == 'candidate@example.com'
    assert 'phone_normalized' not in str(session.duplicate_statement.whereclause)
