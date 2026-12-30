import asyncio
import os
from types import SimpleNamespace
from uuid import UUID

os.environ.setdefault('DATABASE_URL', 'postgresql+asyncpg://test:test@localhost/test')
os.environ.setdefault('JWT_SECRET', 'test-secret-with-at-least-32-characters')

from backend.app.models import Candidate
from backend.app.services.extractor import ExtractedProfile
from backend.app import worker
from backend.app.services.search_cache import candidate_search_cache


class FakeSession:
    def __init__(self, candidate):
        self.candidate = candidate
        self.commits = 0
        self.events = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return None

    async def get(self, _model, _candidate_id):
        return self.candidate

    async def commit(self):
        self.commits += 1

    def add(self, item):
        self.events.append(item)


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


def test_unexpected_resume_extraction_failure_marks_candidate_for_review(monkeypatch, tmp_path):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000001')
    session = FakeSession(candidate)
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'placeholder')

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path)))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'resume text')

    def fail_build_profile(_text, _filename=None):
        raise RuntimeError('parser regression')

    monkeypatch.setattr(worker, 'build_profile', fail_build_profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.extraction_status == 'failed'
    assert candidate.extraction_review_required is True
    assert candidate.extraction_warnings == '["Resume extraction failed unexpectedly; HR review is required."]'
    assert [event.event_type for event in session.events] == ['resume.extraction_failed']
    assert session.commits == 2


def test_single_extracted_identifier_does_not_compare_missing_identity_fields(monkeypatch, tmp_path):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000002')
    session = SuccessfulSession(candidate)
    candidate_search_cache[('worker-test',)] = (0.0, object())
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'placeholder')
    profile = ExtractedProfile(
        full_name='Candidate', email='candidate@example.com', phone=None, location=None, skills=None,
        experience_years=None, job_titles=None, previous_companies=None, education=None,
        certifications=None, keywords=None, extracted_text='Candidate candidate@example.com', warnings=[],
    )

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path)))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'resume text')
    monkeypatch.setattr(worker, 'build_profile', lambda _text, _filename=None: profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.extraction_status == 'complete'
    assert candidate.email_normalized == 'candidate@example.com'
    assert candidate_search_cache == {}
    assert 'phone_normalized' not in str(session.duplicate_statement.whereclause)
    assert [event.event_type for event in session.events] == ['resume.extraction_complete']


def test_resume_reprocessing_preserves_existing_reviewed_fields_when_extraction_is_missing(monkeypatch, tmp_path):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000004')
    candidate.skills = 'Python, PostgreSQL'
    candidate.job_titles = 'Senior Engineer'
    candidate.previous_companies = 'Acme Ltd'
    candidate.education = 'B.Tech Computer Science'
    candidate.certifications = 'AWS Certified Developer'
    candidate.keywords = 'reviewed keyword set'
    session = SuccessfulSession(candidate)
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'placeholder')
    profile = ExtractedProfile(
        full_name=None, email=None, phone=None, location=None, skills=None,
        experience_years=None, job_titles=None, previous_companies=None, education=None,
        certifications=None, keywords=None, extracted_text='Unstructured resume text', warnings=['Skills could not be confidently identified.'],
    )

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path)))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'resume text')
    monkeypatch.setattr(worker, 'build_profile', lambda _text, _filename=None: profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.skills == 'Python, PostgreSQL'
    assert candidate.job_titles == 'Senior Engineer'
    assert candidate.previous_companies == 'Acme Ltd'
    assert candidate.education == 'B.Tech Computer Science'
    assert candidate.certifications == 'AWS Certified Developer'
    assert candidate.keywords == 'reviewed keyword set'
    assert candidate.extracted_text == 'Unstructured resume text'
    assert candidate.extraction_review_required is True


def test_worker_repairs_legacy_non_name_artifact_when_extraction_finds_name(monkeypatch, tmp_path):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000005')
    candidate.full_name = '\uf147Summary'
    session = SuccessfulSession(candidate)
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'placeholder')
    profile = ExtractedProfile(
        full_name='Neethus', email=None, phone=None, location=None, skills=None,
        experience_years=None, job_titles=None, previous_companies=None, education=None,
        certifications=None, keywords=None, extracted_text='Neethus', warnings=[],
    )

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path)))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'resume text')
    monkeypatch.setattr(worker, 'build_profile', lambda _text, _filename=None: profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.full_name == 'Neethus'


def test_worker_stores_extracted_name_when_new_candidate_has_no_name(monkeypatch, tmp_path):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000031')
    candidate.full_name = None
    session = SuccessfulSession(candidate)
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'placeholder')
    profile = ExtractedProfile(
        full_name='Arun Raj', email='arun@example.com', phone=None, location=None, skills=None,
        experience_years=None, job_titles=None, previous_companies=None, education=None,
        certifications=None, keywords=None, extracted_text='resume text', warnings=[],
    )

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path)))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'resume text')
    monkeypatch.setattr(worker, 'build_profile', lambda _text, _filename=None: profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.full_name == 'Arun Raj'
    assert candidate.email == 'arun@example.com'
    assert candidate.extraction_status == 'complete'


def test_worker_keeps_cautious_filename_name_for_hr_review(monkeypatch, tmp_path):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000032')
    session = SuccessfulSession(candidate)
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'placeholder')
    profile = ExtractedProfile(
        full_name='Qliksense Developer Harshil', email=None, phone=None, location=None, skills=None,
        experience_years=None, job_titles=None, previous_companies=None, education=None,
        certifications=None, keywords=None, extracted_text='resume text',
        warnings=['Full name inferred from resume filename; HR review is required.'],
    )

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path)))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'resume text')
    monkeypatch.setattr(worker, 'build_profile', lambda _text, _filename=None: profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.full_name == 'Qliksense Developer Harshil'
    assert candidate.extraction_review_required is True
    assert 'inferred from resume filename' in candidate.extraction_warnings


def test_worker_clears_legacy_icon_name_when_extraction_has_no_reliable_name(monkeypatch, tmp_path):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000006')
    candidate.full_name = '\ue947'
    session = SuccessfulSession(candidate)
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'placeholder')
    profile = ExtractedProfile(
        full_name=None, email=None, phone=None, location=None, skills=None,
        experience_years=None, job_titles=None, previous_companies=None, education=None,
        certifications=None, keywords=None, extracted_text='', warnings=['No text was extracted; this document may be scanned or unreadable and requires HR review.'],
    )

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path)))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: '')
    monkeypatch.setattr(worker, 'build_profile', lambda _text, _filename=None: profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.full_name is None
    assert candidate.extraction_review_required is True
    assert 'Stored candidate name was not reliable and was cleared for HR review.' in candidate.extraction_warnings


def test_worker_clears_phone_only_legacy_name_when_extraction_has_no_reliable_name(monkeypatch, tmp_path):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000007')
    candidate.full_name = '+91-9567996744'
    session = SuccessfulSession(candidate)
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'placeholder')
    profile = ExtractedProfile(
        full_name=None, email=None, phone='+91-9567996744', location=None, skills=None,
        experience_years=None, job_titles=None, previous_companies=None, education=None,
        certifications=None, keywords=None, extracted_text='phone only', warnings=[],
    )

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'get_settings', lambda: SimpleNamespace(resume_storage_root=str(tmp_path)))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: 'phone only')
    monkeypatch.setattr(worker, 'build_profile', lambda _text, _filename=None: profile)

    asyncio.run(worker._process_resume(candidate.id, 'candidate/original.pdf'))

    assert candidate.full_name is None
    assert candidate.extraction_review_required is True
    assert 'Stored candidate name was not reliable and was cleared for HR review.' in candidate.extraction_warnings


def test_worker_rejects_resume_storage_path_traversal(monkeypatch):
    candidate = Candidate()
    candidate.id = UUID('00000000-0000-0000-0000-000000000003')
    session = FakeSession(candidate)

    monkeypatch.setattr(worker, 'session_factory', FakeSessionFactory(session))
    monkeypatch.setattr(worker, 'extract_text', lambda _path: (_ for _ in ()).throw(AssertionError('file must not be read')))

    asyncio.run(worker._process_resume(candidate.id, '../outside.pdf'))

    assert candidate.extraction_status == 'failed'
    assert candidate.extraction_warnings == '["Resume file not found."]'
    assert [event.event_type for event in session.events] == ['resume.extraction_failed']
