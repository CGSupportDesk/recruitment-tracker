import asyncio
import hashlib
import io
import os
import asyncio
from uuid import UUID

os.environ.setdefault('DATABASE_URL', 'postgresql+asyncpg://test:test@localhost/test')
os.environ.setdefault('JWT_SECRET', 'test-secret-with-at-least-32-characters')

import pytest
from datetime import datetime, timedelta, timezone

pytest.importorskip('celery')
import jwt
from fastapi.testclient import TestClient
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.db import get_db
from backend.app.main import app, display_extraction_warnings, invalidate_candidate_search_cache, missing_core_resume_fields, profile_response
from backend.app.models import Candidate
from backend.app.services.rate_limit import public_career_rate_limit, staff_login_rate_limit


async def no_database():
    yield None


app.dependency_overrides[get_db] = no_database


async def no_rate_limit():
    return None


app.dependency_overrides[public_career_rate_limit] = no_rate_limit
app.dependency_overrides[staff_login_rate_limit] = no_rate_limit


def token(role: str) -> str:
    return jwt.encode(
        {'id': '00000000-0000-0000-0000-000000000001', 'role': role},
        'test-secret-with-at-least-32-characters',
        algorithm='HS256',
    )


def test_candidate_search_cache_invalidation_drops_stale_pages_without_touching_locks():
    from backend.app import main

    cache_key = ('admin', 'user', '', '', '', '', None, None, 1, 10)
    main._candidate_search_cache[cache_key] = (0.0, object())
    lock = asyncio.Lock()
    main._candidate_search_locks[cache_key] = lock

    invalidate_candidate_search_cache()

    assert main._candidate_search_cache == {}
    assert main._candidate_search_locks[cache_key] is lock


def test_candidate_search_reuses_a_scoped_page_within_the_cache_window():
    from backend.app.main import search_candidates

    invalidate_candidate_search_cache()
    candidate = Candidate(
        id=UUID('00000000-0000-0000-0000-000000000091'),
        full_name='Cached Search Profile',
        location='Kochi',
        job_titles='Recruiter',
        extraction_status='complete',
        extraction_review_required=False,
        resume_fingerprint='b' * 64,
        created_at=datetime.now(timezone.utc),
    )
    candidate.resumes = []

    class RowResult:
        def all(self):
            return [(candidate,)]

    class ScopedSession:
        def __init__(self):
            self.execute_calls = 0

        async def execute(self, statement):
            self.execute_calls += 1
            return RowResult()

    session = ScopedSession()
    claims = {'id': '00000000-0000-0000-0000-000000000092', 'role': 'admin'}
    first = asyncio.run(search_candidates(query=None, skill=None, min_experience=None, page=1, page_size=10, claims=claims, db=session))
    second = asyncio.run(search_candidates(query=None, skill=None, min_experience=None, page=1, page_size=10, claims=claims, db=session))

    assert first.items[0].full_name == 'Cached Search Profile'
    assert second.items[0].full_name == 'Cached Search Profile'
    assert session.execute_calls == 1
    invalidate_candidate_search_cache()


def test_api_route_surface_requires_authentication_or_explicit_public_boundary():
    public_paths = {'/api/health', '/api/auth/login', '/api/careers', '/api/careers/upload', '/api/careers/upload-multipart'}
    internal_routes = []

    for route in app.routes:
        path = getattr(route, 'path', '')
        if not path.startswith('/api'):
            continue
        dependency_names = {
            getattr(dependency.call, '__name__', '')
            for dependency in getattr(route, 'dependant', None).dependencies
        }
        if path in public_paths:
            if path == '/api/auth/login':
                assert 'staff_login_rate_limit' in dependency_names
            elif path in {'/api/careers', '/api/careers/upload', '/api/careers/upload-multipart'}:
                assert 'public_career_rate_limit' in dependency_names
            else:
                assert path == '/api/health'
            continue
        internal_routes.append(path)
        assert {'require_hr', 'require_admin'} & dependency_names, (
            f'Internal API route {path} has no staff authorization dependency.'
        )

    assert internal_routes


def test_public_multipart_resume_upload_streams_and_delegates(monkeypatch):
    from backend.app.main import public_career_upload_multipart
    from fastapi import UploadFile

    captured = {}

    async def persist(filename, content_type, raw, _db):
        captured.update(filename=filename, content_type=content_type, raw=raw)
        return {'candidate_id': 'candidate-1', 'application_token': 'token-1', 'url': '/candidate-1'}

    monkeypatch.setattr('backend.app.main._persist_public_resume', persist)
    upload = UploadFile(file=io.BytesIO(b'%PDF-1.7 sample'), filename='candidate.pdf', headers={'content-type': 'application/pdf'})

    response = asyncio.run(public_career_upload_multipart(upload, None, None))

    assert response['candidate_id'] == 'candidate-1'
    assert captured == {'filename': 'candidate.pdf', 'content_type': 'application/pdf', 'raw': b'%PDF-1.7 sample'}


def test_public_multipart_resume_upload_rejects_oversized_file(monkeypatch):
    from backend.app.main import public_career_upload_multipart, settings
    from fastapi import UploadFile

    monkeypatch.setattr(settings, 'max_resume_bytes', 4)
    upload = UploadFile(file=io.BytesIO(b'%PDF-1.7'), filename='candidate.pdf', headers={'content-type': 'application/pdf'})

    with pytest.raises(HTTPException, match='Resume exceeds the configured size limit'):
        asyncio.run(public_career_upload_multipart(upload, None, None))


def test_profile_response_hides_legacy_identity_artifact():
    candidate = Candidate(
        id=UUID('00000000-0000-0000-0000-000000000099'),
        full_name='+91-9567996744',
        extraction_status='complete',
        extraction_review_required=False,
        created_at=datetime.now(timezone.utc),
    )
    candidate.resumes = []

    response = profile_response(candidate)

    assert response.full_name is None
    assert response.extraction_review_required is True


@pytest.mark.parametrize(
    ('stored', 'expected'),
    [
        (None, None),
        ('[]', None),
        ('["Missing location", "Phone needs review"]', 'Missing location · Phone needs review'),
        ('Created manually; review profile details.', 'Created manually; review profile details.'),
    ],
)
def test_display_extraction_warnings_normalizes_legacy_values(stored, expected):
    assert display_extraction_warnings(stored) == expected


def test_profile_response_hides_empty_legacy_warning_array():
    candidate = Candidate(
        id=UUID('00000000-0000-0000-0000-000000000098'),
        full_name='Asha Rao',
        extraction_status='complete',
        extraction_warnings='[]',
        extraction_review_required=False,
        created_at=datetime.now(timezone.utc),
    )
    candidate.resumes = []

    response = profile_response(candidate)

    assert response.extraction_warnings is None


def test_profile_response_hides_legacy_date_fragment_stored_as_phone():
    candidate = Candidate(
        id=UUID('00000000-0000-0000-0000-000000000097'),
        full_name='Nadeem Nakkashi',
        phone='2023 - 06',
        extraction_status='complete',
        extraction_review_required=False,
        created_at=datetime.now(timezone.utc),
    )
    candidate.resumes = []

    response = profile_response(candidate)

    assert response.phone is None
    assert response.extraction_review_required is True


def test_profile_response_marks_missing_core_resume_fields_for_review():
    from backend.app.models import Resume

    candidate = Candidate(
        id=UUID('00000000-0000-0000-0000-000000000096'),
        full_name='Asha Rao',
        email='asha@example.com',
        phone='+91 9999999999',
        extraction_status='complete',
        extraction_review_required=False,
        created_at=datetime.now(timezone.utc),
    )
    candidate.resumes = [Resume(
        id=UUID('00000000-0000-0000-0000-000000000095'),
        candidate_id=candidate.id,
        original_filename='asha.pdf',
        storage_key='asha.pdf',
        mime_type='application/pdf',
        size_bytes=10,
        fingerprint='f' * 64,
    )]

    response = profile_response(candidate)

    assert response.extraction_review_required is True
    assert response.extraction_warnings is not None
    assert 'Location' in response.extraction_warnings
    assert 'Latest designation' in response.extraction_warnings


def test_missing_core_resume_fields_helper_is_explicit_and_conservative():
    class Profile:
        full_name = 'Asha Rao'
        email = 'asha@example.com'
        phone = '+91 9999999999'
        location = None
        job_titles = None

    assert missing_core_resume_fields(Profile()) == ['Location', 'Latest designation']


def test_health_is_public_and_identifies_oracle_service():
    response = TestClient(app).get('/health', headers={'Origin': 'https://truhyre.theclosinggap.net'})

    assert response.status_code == 200
    assert response.json() == {'status': 'ok', 'service': 'truhyre-oracle-api'}
    assert response.headers['Server-Timing'].startswith('app;dur=')
    assert 'server-timing' in response.headers['access-control-expose-headers'].lower()


def test_api_sets_baseline_security_headers():
    response = TestClient(app).get('/health')
    assert response.headers['X-Content-Type-Options'] == 'nosniff'
    assert response.headers['X-Frame-Options'] == 'DENY'
    assert response.headers['Referrer-Policy'] == 'strict-origin-when-cross-origin'
    assert response.headers['Permissions-Policy'] == 'camera=(), microphone=(), geolocation=()'


def test_cors_preflight_allows_only_approved_hosted_frontends():
    client = TestClient(app)
    approved = client.options(
        '/api/v1/presence',
        headers={
            'Origin': 'https://truhyre.theclosinggap.net',
            'Access-Control-Request-Method': 'GET',
            'Access-Control-Request-Headers': 'Authorization,Content-Type,Range',
        },
    )
    rejected = client.options(
        '/api/v1/presence',
        headers={
            'Origin': 'https://example.invalid',
            'Access-Control-Request-Method': 'GET',
            'Access-Control-Request-Headers': 'Authorization,Content-Type',
        },
    )

    assert approved.status_code == 200
    assert approved.headers['access-control-allow-origin'] == 'https://truhyre.theclosinggap.net'
    assert approved.headers['access-control-allow-credentials'] == 'true'
    assert 'range' in approved.headers['access-control-allow-headers'].lower()
    assert rejected.status_code == 400
    assert 'access-control-allow-origin' not in rejected.headers


def test_ai_assist_converts_unexpected_provider_failure_to_safe_fallback(monkeypatch):
    from backend.app import main

    async def broken_provider(*_args, **_kwargs):
        raise ValueError('unexpected provider contract failure')

    monkeypatch.setattr(main, 'assist_with_groq', broken_provider)
    response = TestClient(app).post(
        '/api/v1/ai/assist',
        headers={'Authorization': f'Bearer {token("hr_lead")}', 'Origin': 'https://truhyre.theclosinggap.net'},
        json={'mode': 'guidebook', 'content': 'React engineer role'},
    )

    assert response.status_code == 200
    assert response.json()['provider'] == 'local-fallback'


def test_team_chat_send_records_audit_with_staff_claims(monkeypatch):
    from backend.app import main
    from backend.app.main import create_chat_message
    from backend.app.models import StaffUser
    from backend.app.schemas import ChatMessageCreate

    user_id = UUID('00000000-0000-0000-0000-000000000001')
    audit_calls = []

    async def capture_audit(db, claims, action, entity_type, entity_id=None, metadata=None):
        audit_calls.append((claims, action, entity_type, entity_id, metadata))

    class ChatSession:
        def add(self, item):
            if isinstance(item, main.ChatMessage):
                item.id = UUID('00000000-0000-0000-0000-000000000002')

        async def flush(self):
            return None

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

        async def get(self, model, _id):
            if model is StaffUser:
                return StaffUser(id=user_id, username='exec', full_name='Executive User', role='hr_executive', password_hash='hash')
            return None

    monkeypatch.setattr(main, 'write_audit', capture_audit)
    claims = {'id': str(user_id), 'role': 'hr_executive'}
    result = asyncio.run(create_chat_message(ChatMessageCreate(message='Hello team'), claims=claims, db=ChatSession()))

    assert result['message']['body'] == 'Hello team'
    assert audit_calls == [(claims, 'chat.message_created', 'chat_message', UUID('00000000-0000-0000-0000-000000000002'), {})]


def test_team_chat_list_marks_unread_messages_for_cold_load_alerts():
    from backend.app import main
    from backend.app.main import list_chat
    from backend.app.models import ChatMessage, ChatRead

    user_id = UUID('00000000-0000-0000-0000-000000000001')
    sender_id = UUID('00000000-0000-0000-0000-000000000002')
    read_at = datetime(2026, 12, 31, 9, 0, tzinfo=timezone.utc)
    message = ChatMessage(id=UUID('00000000-0000-0000-0000-000000000003'), sender_id=sender_id, body='Unread update', created_at=read_at + timedelta(minutes=1))

    class Result:
        def all(self):
            return [(message, 'HR Lead')]

    class ChatSession:
        async def execute(self, _statement):
            return Result()

        async def get(self, model, _id):
            if model is ChatRead:
                return ChatRead(user_id=user_id, last_read_at=read_at)
            return None

        async def scalar(self, _statement):
            return 1

    result = asyncio.run(list_chat(limit=100, claims={'id': str(user_id), 'role': 'admin'}, db=ChatSession()))
    assert result['unread_count'] == 1
    assert result['messages'][0]['is_unread'] is True


def test_readiness_returns_200_when_database_and_redis_are_available(monkeypatch):
    from backend.app import main

    class FakeSession:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            return None

        async def execute(self, _statement):
            return None

    class FakeRedis:
        @classmethod
        def from_url(cls, *_args, **_kwargs):
            return cls()

        async def ping(self):
            return True

        async def aclose(self):
            return None

    monkeypatch.setattr(main, 'session_factory', lambda: (lambda: FakeSession()))
    monkeypatch.setattr(main, 'Redis', FakeRedis)

    response = TestClient(app).get('/ready')

    assert response.status_code == 200
    assert response.json() == {'status': 'ready', 'checks': {'database': 'ok', 'migrations': 'ok', 'redis': 'ok'}}


def test_readiness_can_fail_closed_when_resume_volume_is_unavailable(monkeypatch, tmp_path):
    from backend.app import main

    class FakeSession:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            return None

        async def execute(self, _statement):
            return None

    class FakeRedis:
        @classmethod
        def from_url(cls, *_args, **_kwargs):
            return cls()

        async def ping(self):
            return True

        async def aclose(self):
            return None

    monkeypatch.setattr(main, 'session_factory', lambda: (lambda: FakeSession()))
    monkeypatch.setattr(main, 'Redis', FakeRedis)
    monkeypatch.setattr(main.settings, 'require_resume_storage_ready', True)
    monkeypatch.setattr(main.settings, 'resume_storage_root', str(tmp_path / 'missing-volume'))
    monkeypatch.setattr(main.settings, 'min_resume_free_bytes', 1)
    monkeypatch.setattr(main.settings, 'min_resume_total_bytes', 1)

    response = TestClient(app).get('/ready')

    assert response.status_code == 503
    assert response.json()['checks'] == {'database': 'ok', 'migrations': 'ok', 'redis': 'ok', 'resume_storage': 'unavailable', 'resume_storage_capacity': 'unavailable'}


def test_readiness_reports_resume_capacity_separately_from_free_space(monkeypatch, tmp_path):
    from backend.app import main

    monkeypatch.setattr(main.settings, 'require_resume_storage_ready', True)
    monkeypatch.setattr(main.settings, 'resume_storage_root', str(tmp_path))
    monkeypatch.setattr(main.settings, 'min_resume_free_bytes', 0)
    monkeypatch.setattr(main.settings, 'min_resume_total_bytes', 10**18)

    response = TestClient(app).get('/ready')

    assert response.status_code == 503
    assert response.json()['checks']['resume_storage'] == 'ok'
    assert response.json()['checks']['resume_storage_capacity'] == 'unavailable'


def test_readiness_accepts_a_mounted_volume_that_meets_both_storage_gates(monkeypatch, tmp_path):
    from backend.app import main
    from types import SimpleNamespace

    class FakeSession:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            return None

        async def execute(self, _statement):
            return None

    class FakeRedis:
        @classmethod
        def from_url(cls, *_args, **_kwargs):
            return cls()

        async def ping(self):
            return True

        async def aclose(self):
            return None

    monkeypatch.setattr(main, 'session_factory', lambda: (lambda: FakeSession()))
    monkeypatch.setattr(main, 'Redis', FakeRedis)
    monkeypatch.setattr(main.settings, 'require_resume_storage_ready', True)
    monkeypatch.setattr(main.settings, 'resume_storage_root', str(tmp_path))
    monkeypatch.setattr(main.settings, 'min_resume_free_bytes', 10)
    monkeypatch.setattr(main.settings, 'min_resume_total_bytes', 50 * 1024 * 1024 * 1024)
    monkeypatch.setattr(
        main.shutil,
        'disk_usage',
        lambda _root: SimpleNamespace(total=60 * 1024 * 1024 * 1024, free=20 * 1024 * 1024 * 1024, used=40 * 1024 * 1024 * 1024),
    )

    response = TestClient(app).get('/ready')

    assert response.status_code == 200
    assert response.json()['checks']['resume_storage'] == 'ok'
    assert response.json()['checks']['resume_storage_capacity'] == 'ok'


def test_readiness_returns_503_when_a_dependency_is_unavailable(monkeypatch):
    from backend.app import main

    class FailingSession:
        async def __aenter__(self):
            raise RuntimeError('database unavailable')

        async def __aexit__(self, *_):
            return None

    class FakeRedis:
        @classmethod
        def from_url(cls, *_args, **_kwargs):
            return cls()

        async def ping(self):
            raise RuntimeError('redis unavailable')

        async def aclose(self):
            return None

    monkeypatch.setattr(main, 'session_factory', lambda: (lambda: FailingSession()))
    monkeypatch.setattr(main, 'Redis', FakeRedis)

    response = TestClient(app).get('/ready')

    assert response.status_code == 503
    assert response.json() == {'status': 'not_ready', 'checks': {'database': 'unavailable', 'migrations': 'unavailable', 'redis': 'unavailable'}}


def test_readiness_times_out_slow_dependencies_instead_of_hanging(monkeypatch):
    from backend.app import main

    class SlowSession:
        async def __aenter__(self):
            await asyncio.sleep(1)
            return self

        async def __aexit__(self, *_):
            return None

        async def execute(self, _statement):
            return None

    class SlowRedis:
        @classmethod
        def from_url(cls, *_args, **_kwargs):
            return cls()

        async def ping(self):
            await asyncio.sleep(1)

        async def aclose(self):
            return None

    monkeypatch.setattr(main, 'session_factory', lambda: (lambda: SlowSession()))
    monkeypatch.setattr(main, 'Redis', SlowRedis)
    monkeypatch.setattr(main.settings, 'readiness_timeout_seconds', 0.01)

    response = TestClient(app).get('/ready')

    assert response.status_code == 503
    assert response.json() == {'status': 'not_ready', 'checks': {'database': 'unavailable', 'migrations': 'unavailable', 'redis': 'unavailable'}}


def test_retention_audit_requires_authentication():
    response = TestClient(app).get('/api/v1/retention/audit')

    assert response.status_code == 401


@pytest.mark.parametrize('path', [
    '/api/auth/me',
    '/api/users',
    '/api/v1/audit-events',
    '/api/v1/retention/audit',
    '/api/v1/applications',
    '/api/v1/applications/00000000-0000-0000-0000-000000000001',
    '/api/v1/attendance',
    '/api/v1/clients',
    '/api/v1/recruitment-data',
    '/api/v1/candidates/search',
    '/api/v1/candidates/00000000-0000-0000-0000-000000000001',
    '/api/v1/candidates/00000000-0000-0000-0000-000000000001/history',
    '/api/v1/resumes/00000000-0000-0000-0000-000000000001/content',
    '/api/v1/roles',
    '/api/v1/roles/00000000-0000-0000-0000-000000000001/matches',
    '/api/v1/client-submissions',
    '/api/v1/placements',
    '/api/v1/tasks',
    '/api/v1/communications',
    '/api/v1/notifications',
    '/api/v1/command-centre',
    '/api/v1/team-command-centre',
    '/api/v1/reports/productivity',
])
def test_protected_get_surfaces_require_authentication(path):
    response = TestClient(app).get(path)

    assert response.status_code == 401


def test_task_reads_apply_bounded_limits():
    from backend.app.main import list_tasks, team_command_centre

    class EmptyResult:
        def all(self):
            return []

        def scalars(self):
            return self

    class TaskSession:
        def __init__(self):
            self.statements = []

        async def execute(self, statement):
            self.statements.append(str(statement))
            return EmptyResult()

    task_session = TaskSession()
    assert asyncio.run(list_tasks(limit=7, _={'role': 'admin'}, claims={'role': 'admin'}, db=task_session)) == []
    assert 'LIMIT :param_' in task_session.statements[0]

    team_session = TaskSession()
    result = asyncio.run(team_command_centre(limit=3, claims={'role': 'admin'}, db=team_session))
    assert result['tasks'] == []
    assert 'LIMIT :param_' in team_session.statements[0]


def test_application_queue_supports_opt_in_pagination():
    from backend.app.main import list_applications

    class EmptyResult:
        def all(self):
            return []

    class ListSession:
        def __init__(self):
            self.statements = []

        async def execute(self, statement):
            self.statements.append(str(statement))
            return EmptyResult()

        async def scalar(self, _statement):
            return 12

    session = ListSession()
    result = asyncio.run(list_applications(page=2, page_size=7, claims={'role': 'admin'}, db=session))

    assert result == {'applications': [], 'total': 12, 'page': 2, 'page_size': 7}
    assert 'LIMIT :param_' in session.statements[0]
    assert 'OFFSET :param_' in session.statements[0]


def test_application_queue_searches_candidate_role_and_owner_fields():
    from backend.app.main import list_applications

    class EmptyResult:
        def all(self):
            return []

    class ListSession:
        def __init__(self):
            self.statements = []

        async def execute(self, statement):
            self.statements.append(str(statement))
            return EmptyResult()

        async def scalar(self, _statement):
            return 0

    session = ListSession()
    result = asyncio.run(list_applications(query='Senior Recruiter', page=1, page_size=10, claims={'role': 'admin'}, db=session))

    assert result == {'applications': [], 'total': 0, 'page': 1, 'page_size': 10}
    # SQLAlchemy renders PostgreSQL ``ilike`` as ``LIKE lower(...)`` in the
    # compiled statement used by this lightweight test session.
    assert session.statements[0].count('lower(') >= 5


def test_executive_application_queue_keeps_populated_assignments_scoped():
    from backend.app.main import list_applications
    from backend.app.models import Application, Candidate, Role, StaffUser

    executive_id = UUID('00000000-0000-0000-0000-000000000071')
    candidate_id = UUID('00000000-0000-0000-0000-000000000072')
    role_id = UUID('00000000-0000-0000-0000-000000000073')
    application = Application(
        id=UUID('00000000-0000-0000-0000-000000000074'),
        candidate_id=candidate_id,
        role_id=role_id,
        assigned_to=executive_id,
        status='Assigned',
    )
    candidate = Candidate(id=candidate_id, full_name='Assigned Candidate', resume_fingerprint='7' * 64)
    role = Role(id=role_id, title='Recruiter')
    assignee = StaffUser(id=executive_id, full_name='Assigned Executive', username='assigned.exec', role='hr_executive')

    class RowResult:
        def all(self):
            return [(application, candidate, role, assignee)]

    class ScopedSession:
        def __init__(self):
            self.statements = []

        async def execute(self, statement):
            self.statements.append(str(statement))
            return RowResult()

        async def scalar(self, _statement):
            return 1

    session = ScopedSession()
    result = asyncio.run(list_applications(
        page=1,
        page_size=10,
        claims={'id': str(executive_id), 'role': 'hr_executive'},
        db=session,
    ))

    assert result['total'] == 1
    assert result['applications'][0]['candidate_name'] == 'Assigned Candidate'
    assert result['applications'][0]['assigned_name'] == 'Assigned Executive'
    assert 'applications.assigned_to' in session.statements[0]


def test_executive_candidate_detail_returns_an_assigned_profile_with_scope_predicate():
    from backend.app.main import get_candidate
    from backend.app.models import Candidate

    candidate_id = UUID('00000000-0000-0000-0000-000000000075')
    candidate = Candidate(
        id=candidate_id,
        full_name='Assigned Profile',
        resume_fingerprint='8' * 64,
        extraction_status='complete',
        extraction_review_required=False,
        created_at=datetime.now(timezone.utc),
    )
    candidate.resumes = []
    statement_text = []

    class ScopedSession:
        async def scalar(self, statement):
            statement_text.append(str(statement))
            return candidate

    result = asyncio.run(get_candidate(
        candidate_id,
        {'id': '00000000-0000-0000-0000-000000000076', 'role': 'hr_executive'},
        ScopedSession(),
    ))

    assert result.full_name == 'Assigned Profile'
    assert 'owner_id' in statement_text[0]
    assert 'applications.assigned_to' in statement_text[0]


def test_executive_candidate_search_returns_assigned_profile_with_scope_predicate():
    from backend.app.main import search_candidates
    from backend.app.models import Candidate

    candidate = Candidate(
        id=UUID('00000000-0000-0000-0000-000000000077'),
        full_name='Searchable Assigned Profile',
        location='Kochi',
        job_titles='Recruiter',
        extraction_status='complete',
        extraction_review_required=False,
        resume_fingerprint='9' * 64,
        created_at=datetime.now(timezone.utc),
    )
    candidate.resumes = []
    statement_text = []

    class RowResult:
        def all(self):
            return [(candidate,)]

    class ScopedSession:
        async def execute(self, statement):
            statement_text.append(str(statement))
            return RowResult()

    result = asyncio.run(search_candidates(
        query=None,
        skill=None,
        min_experience=None,
        page=1,
        page_size=10,
        claims={'id': '00000000-0000-0000-0000-000000000078', 'role': 'hr_executive'},
        db=ScopedSession(),
    ))

    assert result.items[0].full_name == 'Searchable Assigned Profile'
    assert 'owner_id' in statement_text[0]
    assert 'applications.assigned_to' in statement_text[0]


def test_executive_candidate_history_requires_visible_profile_and_returns_events():
    from backend.app.main import candidate_history
    from backend.app.models import Candidate, CandidateEvent

    candidate_id = UUID('00000000-0000-0000-0000-000000000079')
    candidate = Candidate(id=candidate_id, resume_fingerprint='a' * 64)
    event = CandidateEvent(
        id=UUID('00000000-0000-0000-0000-000000000080'),
        candidate_id=candidate_id,
        event_type='application.assigned',
        payload={'assigned_to': '00000000-0000-0000-0000-000000000078'},
        created_at=datetime.now(timezone.utc),
    )
    statements = []

    class ScalarEvents:
        def scalars(self):
            return self

        def all(self):
            return [event]

    class ScopedSession:
        async def scalar(self, statement):
            statements.append(str(statement))
            return candidate

        async def execute(self, statement):
            statements.append(str(statement))
            return ScalarEvents()

    result = asyncio.run(candidate_history(
        candidate_id,
        limit=20,
        claims={'id': '00000000-0000-0000-0000-000000000078', 'role': 'hr_executive'},
        db=ScopedSession(),
    ))

    assert result['candidate_id'] == candidate_id
    assert result['events'][0]['event_type'] == 'application.assigned'
    assert 'owner_id' in statements[0]
    assert 'applications.assigned_to' in statements[0]
    assert 'LIMIT' in statements[1]


def test_executive_can_update_an_assigned_candidate_profile(monkeypatch):
    from backend.app.main import update_candidate
    from backend.app.models import Candidate
    from backend.app.schemas import CandidateUpdate

    candidate_id = UUID('00000000-0000-0000-0000-000000000081')
    candidate = Candidate(
        id=candidate_id,
        full_name='Before Update',
        extraction_status='complete',
        extraction_review_required=False,
        resume_fingerprint='b' * 64,
        created_at=datetime.now(timezone.utc),
    )
    candidate.resumes = []
    statement_text = []

    class ScopedSession:
        async def scalar(self, statement):
            statement_text.append(str(statement))
            return candidate

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

    async def no_event(*_args, **_kwargs):
        return None

    monkeypatch.setattr('backend.app.main.record_candidate_event', no_event)
    monkeypatch.setattr('backend.app.main.write_audit', no_event)
    result = asyncio.run(update_candidate(
        candidate_id,
        CandidateUpdate(full_name='After Update'),
        {'id': '00000000-0000-0000-0000-000000000082', 'role': 'hr_executive'},
        ScopedSession(),
    ))

    assert result.full_name == 'After Update'
    assert 'owner_id' in statement_text[0]
    assert 'applications.assigned_to' in statement_text[0]


def test_executive_candidate_update_hides_an_unassigned_profile():
    from fastapi import HTTPException
    from backend.app.main import update_candidate
    from backend.app.schemas import CandidateUpdate

    class ScopedSession:
        async def scalar(self, _statement):
            return None

    with pytest.raises(HTTPException) as error:
        asyncio.run(update_candidate(
            UUID('00000000-0000-0000-0000-000000000083'),
            CandidateUpdate(full_name='Should not change'),
            {'id': '00000000-0000-0000-0000-000000000084', 'role': 'hr_executive'},
            ScopedSession(),
        ))

    assert error.value.status_code == 404
    assert error.value.detail == 'Candidate not found.'


def test_executive_submission_list_returns_assigned_submission_with_scope_predicates():
    from backend.app.main import list_client_submissions
    from backend.app.models import ClientSubmission

    candidate_id = UUID('00000000-0000-0000-0000-000000000085')
    role_id = UUID('00000000-0000-0000-0000-000000000086')
    submission = ClientSubmission(
        id=UUID('00000000-0000-0000-0000-000000000087'),
        candidate_id=candidate_id,
        role_id=role_id,
        client_id=UUID('00000000-0000-0000-0000-000000000088'),
        candidate_summary='Assigned submission',
        response_status='Awaiting response',
        submitted_at=datetime.now(timezone.utc),
    )
    statements = []

    class ScalarResult:
        def scalars(self):
            return self

        def all(self):
            return [submission]

    class ScopedSession:
        async def scalar(self, statement):
            statements.append(str(statement))
            return 1

        async def execute(self, statement):
            statements.append(str(statement))
            return ScalarResult()

    result = asyncio.run(list_client_submissions(
        page=1,
        page_size=10,
        claims={'id': '00000000-0000-0000-0000-000000000089', 'role': 'hr_executive'},
        db=ScopedSession(),
    ))

    assert result['total'] == 1
    assert result['submissions'][0]['candidate_summary'] == 'Assigned submission'
    assert any('owner_id' in statement and 'applications.assigned_to' in statement for statement in statements)
    assert any('roles.id IN' in statement for statement in statements)


def test_executive_placement_list_returns_assigned_placement_with_scope_predicates():
    from backend.app.main import list_placements
    from backend.app.models import Placement

    placement = Placement(
        id=UUID('00000000-0000-0000-0000-000000000090'),
        candidate_id=UUID('00000000-0000-0000-0000-000000000091'),
        role_id=UUID('00000000-0000-0000-0000-000000000092'),
        client_id=UUID('00000000-0000-0000-0000-000000000093'),
        status='Placed',
    )
    statements = []

    class ScalarResult:
        def scalars(self):
            return self

        def all(self):
            return [placement]

    class ScopedSession:
        async def scalar(self, statement):
            statements.append(str(statement))
            return 1

        async def execute(self, statement):
            statements.append(str(statement))
            return ScalarResult()

    result = asyncio.run(list_placements(
        page=1,
        page_size=10,
        claims={'id': '00000000-0000-0000-0000-000000000094', 'role': 'hr_executive'},
        db=ScopedSession(),
    ))

    assert result['total'] == 1
    assert result['placements'][0]['status'] == 'Placed'
    assert any('owner_id' in statement and 'applications.assigned_to' in statement for statement in statements)
    assert any('roles.id IN' in statement for statement in statements)


def test_executive_task_list_returns_assigned_task_with_scope_predicates():
    from backend.app.main import list_tasks
    from backend.app.models import RecruiterTask

    executive_id = UUID('00000000-0000-0000-0000-000000000095')
    task = RecruiterTask(
        id=UUID('00000000-0000-0000-0000-000000000096'),
        title='Confirm interview',
        task_type='interview_confirmation',
        assignee_id=executive_id,
        candidate_id=UUID('00000000-0000-0000-0000-000000000097'),
        role_id=UUID('00000000-0000-0000-0000-000000000098'),
        client_id=UUID('00000000-0000-0000-0000-000000000099'),
        status='Open',
    )
    statements = []

    class ScalarResult:
        def scalars(self):
            return self

        def all(self):
            return [task]

    class ScopedSession:
        async def execute(self, statement):
            statements.append(str(statement))
            return ScalarResult()

    result = asyncio.run(list_tasks(
        limit=20,
        claims={'id': str(executive_id), 'role': 'hr_executive'},
        db=ScopedSession(),
        _=None,
    ))

    assert result[0]['title'] == 'Confirm interview'
    assert 'assignee_id' in statements[0]
    assert 'applications.assigned_to' in statements[0]
    assert 'role_id IS NULL' in statements[0]


def test_executive_notifications_are_limited_to_personal_tasks_and_interviews():
    from backend.app.main import notifications
    from backend.app.models import Application, Candidate, RecruiterTask

    executive_id = UUID('00000000-0000-0000-0000-000000000110')
    candidate_id = UUID('00000000-0000-0000-0000-000000000111')
    task = RecruiterTask(
        id=UUID('00000000-0000-0000-0000-000000000112'),
        title='Collect interview feedback',
        task_type='feedback_collection',
        assignee_id=executive_id,
        candidate_id=candidate_id,
        status='Open',
        due_at=datetime.now(timezone.utc),
    )
    candidate = Candidate(id=candidate_id, full_name='Assigned Notification Candidate', resume_fingerprint='d' * 64)
    application = Application(
        id=UUID('00000000-0000-0000-0000-000000000113'),
        candidate_id=candidate_id,
        assigned_to=executive_id,
        status='Interview Scheduled',
        interview_date=datetime.now(timezone.utc).date(),
    )
    statements = []
    execute_count = 0

    class TaskResult:
        def scalars(self):
            return self

        def all(self):
            return [task]

    class InterviewResult:
        def all(self):
            return [(application, candidate)]

    class ScopedSession:
        async def execute(self, statement):
            nonlocal execute_count
            execute_count += 1
            statements.append(str(statement))
            return TaskResult() if execute_count == 1 else InterviewResult()

    result = asyncio.run(notifications(
        limit=20,
        claims={'id': str(executive_id), 'role': 'hr_executive'},
        db=ScopedSession(),
    ))

    assert result['count'] == 2
    assert result['notifications'][0]['title'] == 'Collect interview feedback'
    assert result['notifications'][1]['title'] == 'Interview: Assigned Notification Candidate'
    assert 'assignee_id' in statements[0] and 'applications.assigned_to' in statements[0]
    assert 'applications.assigned_to' in statements[1]


def test_executive_command_centre_returns_personal_assigned_work():
    from backend.app.main import command_centre
    from backend.app.models import Application, Candidate, RecruiterTask

    executive_id = UUID('00000000-0000-0000-0000-000000000100')
    candidate_id = UUID('00000000-0000-0000-0000-000000000101')
    task = RecruiterTask(
        id=UUID('00000000-0000-0000-0000-000000000102'),
        title='Call assigned candidate',
        task_type='candidate_call',
        assignee_id=executive_id,
        candidate_id=candidate_id,
        status='Open',
        due_at=datetime.now(timezone.utc),
    )
    candidate = Candidate(id=candidate_id, full_name='Assigned Daily Candidate', resume_fingerprint='c' * 64)
    application = Application(
        id=UUID('00000000-0000-0000-0000-000000000103'),
        candidate_id=candidate_id,
        assigned_to=executive_id,
        status='Interview Scheduled',
        interview_date=datetime.now(timezone.utc).date(),
    )
    statements = []
    execute_count = 0

    class TaskResult:
        def scalars(self):
            return self

        def all(self):
            return [task]

    class InterviewResult:
        def all(self):
            return [(application, candidate)]

    class ScopedSession:
        async def execute(self, statement):
            nonlocal execute_count
            execute_count += 1
            statements.append(str(statement))
            return TaskResult() if execute_count == 1 else InterviewResult()

        async def scalar(self, statement):
            statements.append(str(statement))
            return 1

    result = asyncio.run(command_centre(
        limit=20,
        claims={'id': str(executive_id), 'role': 'hr_executive'},
        db=ScopedSession(),
    ))

    assert result['scope'] == 'personal'
    assert result['tasks'][0]['title'] == 'Call assigned candidate'
    assert result['scheduled_interviews'][0]['candidate_name'] == 'Assigned Daily Candidate'
    assert result['performance']['assigned_candidates'] == 1
    assert 'assignee_id' in statements[0] and 'applications.assigned_to' in statements[0]
    assert 'applications.assigned_to' in statements[1]
    assert 'assignee_id' in statements[2]
    assert 'assigned_to' in statements[3]
    assert 'submitted_by' in statements[4]


def test_hr_lead_team_command_centre_returns_populated_team_workload():
    from backend.app.main import team_command_centre
    from backend.app.models import RecruiterTask, StaffUser

    lead = StaffUser(id=UUID('00000000-0000-0000-0000-000000000104'), username='lead', full_name='HR Lead', role='hr_lead')
    executive = StaffUser(id=UUID('00000000-0000-0000-0000-000000000105'), username='exec', full_name='HR Executive', role='hr_executive')
    task = RecruiterTask(
        id=UUID('00000000-0000-0000-0000-000000000106'),
        title='Collect feedback',
        task_type='feedback_collection',
        assignee_id=executive.id,
        status='Open',
    )
    calls = 0

    class TaskRows:
        def all(self):
            return [(task, executive)]

    class TeamRows:
        def scalars(self):
            return self

        def all(self):
            return [lead, executive]

    class CountRows:
        def all(self):
            return [(executive.id, 2)]

    class TeamSession:
        async def execute(self, _statement):
            nonlocal calls
            calls += 1
            return [TaskRows(), TeamRows(), CountRows()][calls - 1]

    result = asyncio.run(team_command_centre(
        limit=20,
        claims={'id': str(lead.id), 'role': 'hr_lead'},
        db=TeamSession(),
    ))

    assert result['scope'] == 'team'
    assert result['tasks'][0]['assignee_name'] == 'HR Executive'
    assert result['workload'] == [
        {'user_id': lead.id, 'full_name': 'HR Lead', 'role': 'hr_lead', 'open_tasks': 0},
        {'user_id': executive.id, 'full_name': 'HR Executive', 'role': 'hr_executive', 'open_tasks': 2},
    ]


def test_application_queue_default_path_uses_bounded_limit():
    from backend.app.main import list_applications

    class EmptyResult:
        def all(self):
            return []

    class ListSession:
        def __init__(self):
            self.statement = None

        async def execute(self, statement):
            self.statement = str(statement)
            return EmptyResult()

    session = ListSession()
    result = asyncio.run(list_applications(limit=7, page=None, page_size=None, claims={'role': 'admin'}, db=session))

    assert result == {'applications': []}
    assert 'LIMIT :param_' in session.statement


def test_placements_support_opt_in_pagination():
    from backend.app.main import list_placements

    class EmptyResult:
        def scalars(self):
            return self

        def all(self):
            return []

    class ListSession:
        def __init__(self):
            self.statements = []

        async def execute(self, statement):
            self.statements.append(str(statement))
            return EmptyResult()

        async def scalar(self, _statement):
            return 12

    session = ListSession()
    result = asyncio.run(list_placements(page=2, page_size=7, claims={'role': 'admin'}, db=session))

    assert result == {'placements': [], 'total': 12, 'page': 2, 'page_size': 7}
    assert 'LIMIT :param_' in session.statements[0]
    assert 'OFFSET :param_' in session.statements[0]


def test_primary_list_reads_apply_bounded_limits():
    from backend.app.main import (
        list_client_submissions,
        list_clients,
        list_placements,
        list_roles,
        list_staff_users,
    )

    class EmptyResult:
        def all(self):
            return []

        def scalars(self):
            return self

    class ListSession:
        def __init__(self):
            self.statements = []

        async def execute(self, statement):
            self.statements.append(str(statement))
            return EmptyResult()

    for endpoint in (
        list_staff_users,
        list_clients,
        list_roles,
        list_client_submissions,
        list_placements,
    ):
        session = ListSession()
        arguments = {'limit': 7, 'claims': {'role': 'admin'}, 'db': session}
        if endpoint in (list_client_submissions, list_placements):
            arguments.update({'page': None, 'page_size': None})
        result = asyncio.run(endpoint(**arguments))
        assert result is not None
        assert session.statements
        assert all('LIMIT :param_' in statement for statement in session.statements)


def test_recruitment_bootstrap_bounds_compatibility_rows_and_returns_client_rollups():
    from backend.app.main import recruitment_data

    class EmptyResult:
        def all(self):
            return []

        def scalars(self):
            return self

    class ListSession:
        def __init__(self):
            self.statements = []

        async def execute(self, statement):
            self.statements.append(str(statement))
            return EmptyResult()

    session = ListSession()
    result = asyncio.run(recruitment_data(limit=7, claims={'role': 'admin'}, db=session))

    assert result['clients'] == []
    assert result['roles'] == []
    assert result['candidates'] == []
    assert result['client_stats'] == {}
    assert result['limit'] == 7
    assert len(session.statements) == 5
    assert all('LIMIT :param_' in statement for statement in session.statements[:3])


def test_matching_stream_keeps_only_top_recommendations():
    from types import SimpleNamespace
    from backend.app.main import collect_match_recommendations

    candidates = [
        SimpleNamespace(id=UUID(f'00000000-0000-0000-0000-0000000000{index:02d}'), full_name=f'Candidate {index}', skills=skills, keywords=None, extracted_text=None, experience_years=5, job_titles='Engineer', location='Remote', education='Degree', certifications=None, extraction_review_required=False, availability_status='Available')
        for index, skills in enumerate(('Python', 'Python FastAPI', 'Python FastAPI Docker'), start=1)
    ]
    role = SimpleNamespace(required_skills='Python FastAPI Docker', min_experience_years=3, title='Engineer', location='Remote', qualifications='Degree')

    class Stream:
        def __init__(self, items):
            self.items = iter(items)
            self.closed = False

        def __aiter__(self):
            return self

        async def __anext__(self):
            try:
                return next(self.items)
            except StopIteration as exc:
                raise StopAsyncIteration from exc

        async def close(self):
            self.closed = True

    class MatchSession:
        def __init__(self):
            self.stream = Stream(candidates)

        async def stream_scalars(self, _statement):
            return self.stream

    session = MatchSession()
    results = asyncio.run(collect_match_recommendations(session, role, 2))

    assert [item.candidate_name for item in results] == ['Candidate 3', 'Candidate 2']
    assert session.stream.closed is True


def test_expired_staff_token_is_rejected():
    expired = jwt.encode(
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'admin', 'exp': datetime.now(timezone.utc) - timedelta(minutes=1)},
        'test-secret-with-at-least-32-characters',
        algorithm='HS256',
    )
    response = TestClient(app).get('/api/v1/retention/audit', headers={'Authorization': f'Bearer {expired}'})

    assert response.status_code == 401


def test_deleted_staff_token_is_rejected_before_protected_endpoint_access():
    class MissingStaffSession(AsyncSession):
        def __init__(self):
            pass

        async def get(self, *_args):
            return None

    async def missing_staff_database():
        yield MissingStaffSession()

    app.dependency_overrides[get_db] = missing_staff_database
    try:
        response = TestClient(app).get('/api/v1/retention/audit', headers={'Authorization': f'Bearer {token("admin")}'})
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 401
    assert response.json()['detail'] == 'Staff account is no longer active.'


def test_admin_password_reset_revokes_existing_staff_tokens():
    from backend.app.models import StaffUser

    user_id = UUID('00000000-0000-0000-0000-000000000001')
    user = StaffUser(id=user_id, username='admin', full_name='Admin', password_hash='old-hash', role='admin', session_version=1)

    class PasswordSession(AsyncSession):
        def __init__(self):
            pass

        async def get(self, _model, _id):
            return user

        def add(self, _item):
            return None

        async def flush(self):
            return None

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

    async def password_database():
        yield PasswordSession()

    app.dependency_overrides[get_db] = password_database
    try:
        response = TestClient(app).patch(
            f'/api/users/{user_id}',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'password': '1234'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert user.session_version == 2
    assert user.password_hash != 'old-hash'


def test_admin_can_edit_user_identity_role_and_password():
    from backend.app.models import StaffUser

    user_id = UUID('00000000-0000-0000-0000-000000000007')
    admin = StaffUser(id=UUID('00000000-0000-0000-0000-000000000001'), username='admin', full_name='Admin', password_hash='admin-hash', role='admin', session_version=1)
    user = StaffUser(id=user_id, username='old.user', full_name='Old User', password_hash='old-hash', role='hr_executive', session_version=1)
    added = []

    class EditSession(AsyncSession):
        def __init__(self):
            pass

        async def get(self, _model, _id):
            return admin if _id == admin.id else user

        async def scalar(self, _statement):
            return None

        def add(self, item):
            added.append(item)

        async def flush(self):
            return None

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

    async def edit_database():
        yield EditSession()

    app.dependency_overrides[get_db] = edit_database
    try:
        response = TestClient(app).patch(
            f'/api/users/{user_id}',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'username': 'new.user', 'full_name': 'New User', 'role': 'hr_lead', 'password': 'new-password'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert user.username == 'new.user'
    assert user.full_name == 'New User'
    assert user.role == 'hr_lead'
    assert user.session_version == 2
    assert user.password_hash != 'old-hash'
    assert response.json()['user']['username'] == 'new.user'
    assert all('password' not in item.__dict__ for item in added if item.__class__.__name__ == 'AuditEvent')


def test_admin_user_edit_rejects_duplicate_username():
    from backend.app.models import StaffUser

    admin_id = UUID('00000000-0000-0000-0000-000000000001')
    user_id = UUID('00000000-0000-0000-0000-000000000008')
    admin = StaffUser(id=admin_id, username='admin', full_name='Admin', password_hash='admin-hash', role='admin', session_version=1)
    user = StaffUser(id=user_id, username='old.user', full_name='Old User', password_hash='old-hash', role='hr_executive', session_version=1)
    duplicate = StaffUser(id=UUID('00000000-0000-0000-0000-000000000009'), username='taken.user', full_name='Taken', password_hash='hash', role='hr_executive')

    class DuplicateSession(AsyncSession):
        def __init__(self):
            pass

        async def get(self, _model, entity_id):
            return admin if entity_id == admin_id else user

        async def scalar(self, _statement):
            return duplicate

    async def duplicate_database():
        yield DuplicateSession()

    app.dependency_overrides[get_db] = duplicate_database
    try:
        response = TestClient(app).patch(
            f'/api/users/{user_id}',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'username': 'taken.user'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'That username is already in use.'
    assert user.username == 'old.user'


def test_retention_audit_rejects_non_admin_before_database_access():
    response = TestClient(app).get('/api/v1/retention/audit', headers={'Authorization': f'Bearer {token("hr_lead")}'})

    assert response.status_code == 403
    assert response.json()['detail'] == 'Admin access required.'


def test_retention_csv_export_rejects_non_admin_before_database_access():
    response = TestClient(app).get('/api/v1/retention/audit.csv', headers={'Authorization': f'Bearer {token("hr_lead")}'} )

    assert response.status_code == 403
    assert response.json()['detail'] == 'Admin access required.'


def test_admin_retention_audit_reports_stale_candidates_and_storage(monkeypatch):
    from backend.app import main
    from types import SimpleNamespace

    class Result:
        def __init__(self):
            self.calls = 0

        def one(self):
            return SimpleNamespace(candidate_count=2, stale_candidate_count=1)

        def all(self):
            return [(UUID('00000000-0000-0000-0000-000000000099'), 'Old Candidate', 'complete', datetime(2024, 1, 1, tzinfo=timezone.utc))]

    class FakeSession:
        def __init__(self):
            self.result = Result()

        async def execute(self, _statement):
            return self.result

        async def scalar(self, _statement):
            return 5 * 1024 * 1024

    async def retention_database():
        yield FakeSession()

    monkeypatch.setattr(main.shutil, 'disk_usage', lambda _root: SimpleNamespace(total=100 * 1024 * 1024, free=60 * 1024 * 1024))
    app.dependency_overrides[get_db] = retention_database
    try:
        response = TestClient(app).get('/api/v1/retention/audit', headers={'Authorization': f'Bearer {token("admin")}'})
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['candidate_count'] == 2
    assert response.json()['stale_candidate_count'] == 1
    assert response.json()['stale_candidates'][0]['full_name'] == 'Old Candidate'
    assert response.json()['resume_bytes'] == 5 * 1024 * 1024
    assert response.json()['storage_total_bytes'] == 100 * 1024 * 1024
    assert response.json()['storage_free_bytes'] == 60 * 1024 * 1024
    assert response.json()['storage_capacity_required_bytes'] == 50 * 1024 * 1024 * 1024
    assert response.json()['storage_capacity_compliant'] is False
    assert response.json()['deletion_enabled'] is False


def test_admin_retention_csv_export_returns_review_rows(monkeypatch):
    from backend.app import main
    from types import SimpleNamespace

    class Result:
        def one(self):
            return SimpleNamespace(candidate_count=1, stale_candidate_count=1)

        def all(self):
            return [(UUID('00000000-0000-0000-0000-000000000099'), 'Old Candidate', 'complete', datetime(2024, 1, 1, tzinfo=timezone.utc))]

    class FakeSession:
        async def execute(self, _statement):
            return Result()

        async def scalar(self, _statement):
            return 5 * 1024 * 1024

    async def retention_database():
        yield FakeSession()

    monkeypatch.setattr(main.shutil, 'disk_usage', lambda _root: SimpleNamespace(total=100 * 1024 * 1024, free=60 * 1024 * 1024))
    app.dependency_overrides[get_db] = retention_database
    try:
        response = TestClient(app).get('/api/v1/retention/audit.csv', headers={'Authorization': f'Bearer {token("admin")}'} )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.headers['content-type'].startswith('text/csv')
    assert 'attachment; filename="retention-review.csv"' in response.headers['content-disposition']
    assert response.text.splitlines() == [
        'candidate_id,full_name,extraction_status,last_activity_at',
        '00000000-0000-0000-0000-000000000099,Old Candidate,complete,2024-01-01T00:00:00+00:00',
    ]


def test_admin_retention_audit_fails_closed_when_storage_capacity_cannot_be_measured(monkeypatch):
    from backend.app import main
    from types import SimpleNamespace

    class Result:
        def one(self):
            return SimpleNamespace(candidate_count=0, stale_candidate_count=0)

        def all(self):
            return []

    class FakeSession:
        async def execute(self, _statement):
            return Result()

        async def scalar(self, _statement):
            return 0

    async def retention_database():
        yield FakeSession()

    def unavailable_storage(_root):
        raise OSError('resume volume unavailable')

    monkeypatch.setattr(main.shutil, 'disk_usage', unavailable_storage)
    app.dependency_overrides[get_db] = retention_database
    try:
        response = TestClient(app).get('/api/v1/retention/audit', headers={'Authorization': f'Bearer {token("admin")}'})
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['storage_total_bytes'] is None
    assert response.json()['storage_free_bytes'] is None
    assert response.json()['storage_capacity_required_bytes'] == 50 * 1024 * 1024 * 1024
    assert response.json()['storage_capacity_compliant'] is False


def test_admin_cannot_delete_current_account():
    response = TestClient(app).delete(
        '/api/users/00000000-0000-0000-0000-000000000001',
        headers={'Authorization': f'Bearer {token("admin")}'},
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'You cannot delete the account you are currently using.'


def test_admin_cannot_delete_last_admin_account():
    from backend.app.models import StaffUser

    class SingleAdminSession:
        async def get(self, model, _id):
            return StaffUser(id=_id, username='other.admin', full_name='Other Admin', role='admin') if model is StaffUser else None

        async def scalar(self, _statement):
            return 1

    async def single_admin_database():
        yield SingleAdminSession()

    app.dependency_overrides[get_db] = single_admin_database
    try:
        response = TestClient(app).delete(
            '/api/users/00000000-0000-0000-0000-000000000002',
            headers={'Authorization': f'Bearer {token("admin")}'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert response.json()['detail'] == 'At least one admin account must remain.'


def test_admin_cannot_delete_user_with_owned_recruitment_records():
    from backend.app.models import StaffUser

    user_id = UUID('00000000-0000-0000-0000-000000000003')

    class AssignedUserSession:
        async def get(self, model, _id):
            return StaffUser(id=user_id, username='recruiter', full_name='Recruiter', role='hr_executive') if model is StaffUser else None

        async def scalar(self, statement):
            return 1 if 'candidates.owner_id' in str(statement) else 0

    async def assigned_user_database():
        yield AssignedUserSession()

    app.dependency_overrides[get_db] = assigned_user_database
    try:
        response = TestClient(app).delete(
            f'/api/users/{user_id}',
            headers={'Authorization': f'Bearer {token("admin")}'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert 'before deleting this account' in response.json()['detail']


def test_admin_cannot_delete_user_with_attendance_history():
    from backend.app.models import StaffUser

    user_id = UUID('00000000-0000-0000-0000-000000000004')

    class AttendanceUserSession:
        async def get(self, model, _id):
            return StaffUser(id=user_id, username='attendee', full_name='Attendee', role='hr_executive') if model is StaffUser else None

        async def scalar(self, statement):
            return 1 if 'staff_attendance.user_id' in str(statement) else 0

    async def attendance_user_database():
        yield AttendanceUserSession()

    app.dependency_overrides[get_db] = attendance_user_database
    try:
        response = TestClient(app).delete(
            f'/api/users/{user_id}',
            headers={'Authorization': f'Bearer {token("admin")}'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert 'attendance history' in response.json()['detail']


def test_attendance_batch_rejects_duplicate_team_member_records_before_database_work():
    from datetime import date

    duplicate_id = UUID('00000000-0000-0000-0000-000000000005')

    class NoDatabaseWork:
        async def execute(self, _statement):
            raise AssertionError('duplicate batch must be rejected before querying')

    async def duplicate_database():
        yield NoDatabaseWork()

    app.dependency_overrides[get_db] = duplicate_database
    try:
        response = TestClient(app).post(
            '/api/v1/attendance/batch',
                headers={'Authorization': f'Bearer {token("admin")}'},
            json={'records': [
                {'user_id': str(duplicate_id), 'attendance_date': date.today().isoformat(), 'status': 'Present'},
                {'user_id': str(duplicate_id), 'attendance_date': date.today().isoformat(), 'status': 'Absent'},
            ]},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert 'only once' in response.json()['detail']


def test_hr_lead_attendance_review_scopes_members_and_rows_to_executives():
    from datetime import date
    from backend.app.main import list_attendance_review
    from backend.app.models import StaffAttendance, StaffUser

    lead = StaffUser(id=UUID('00000000-0000-0000-0000-000000000006'), username='lead', full_name='Team Lead', role='hr_lead')
    executive = StaffUser(id=UUID('00000000-0000-0000-0000-000000000007'), username='exec', full_name='Team Executive', role='hr_executive')
    attendance = StaffAttendance(user_id=executive.id, attendance_date=date(2027, 1, 2), status='Present', approval_status='pending')
    statements = []

    class Rows:
        def __init__(self, values):
            self.values = values

        def scalars(self):
            return self

        def all(self):
            return self.values

    class Session:
        async def execute(self, statement):
            statements.append(str(statement))
            return Rows([executive] if len(statements) == 1 else [attendance])

    result = asyncio.run(list_attendance_review(year=2027, month=1, claims={'role': 'hr_lead'}, db=Session()))

    assert [member['role'] for member in result['members']] == ['hr_executive']
    assert result['attendance'][0]['user_id'] == executive.id
    assert 'staff_attendance.user_id IN' in statements[1]


def test_hr_lead_cannot_approve_hr_lead_attendance():
    from datetime import date
    from backend.app.main import approve_attendance_batch
    from backend.app.models import StaffUser
    from backend.app.schemas import AttendanceApprovalBatch

    lead = StaffUser(id=UUID('00000000-0000-0000-0000-000000000008'), username='lead', full_name='Other Lead', role='hr_lead')

    class Session:
        async def scalar(self, _statement):
            return lead

    with pytest.raises(HTTPException) as error:
        asyncio.run(approve_attendance_batch(
            AttendanceApprovalBatch(records=[{
                'user_id': lead.id,
                'attendance_date': date(2027, 1, 2),
                'approval_status': 'approved',
            }]),
            claims={'id': '00000000-0000-0000-0000-000000000009', 'role': 'hr_lead'},
            db=Session(),
        ))

    assert error.value.status_code == 403
    assert error.value.detail == 'HR Leads can only approve HR Executive attendance.'


def test_hr_executive_cannot_use_attendance_approval_batch():
    from datetime import date
    from backend.app.main import approve_attendance_batch
    from backend.app.schemas import AttendanceApprovalBatch

    class NoDatabaseWork:
        async def scalar(self, _statement):
            raise AssertionError('HR Executive approval must be rejected before database work')

    with pytest.raises(HTTPException) as error:
        asyncio.run(approve_attendance_batch(
            AttendanceApprovalBatch(records=[{
                'user_id': UUID('00000000-0000-0000-0000-000000000010'),
                'attendance_date': date(2027, 1, 2),
                'approval_status': 'approved',
            }]),
            claims={'id': '00000000-0000-0000-0000-000000000011', 'role': 'hr_executive'},
            db=NoDatabaseWork(),
        ))

    assert error.value.status_code == 403
    assert error.value.detail == 'HR Lead access required.'


def test_attendance_approval_batch_rejects_duplicate_records_before_database_work():
    from datetime import date
    from backend.app.main import approve_attendance_batch
    from backend.app.schemas import AttendanceApprovalBatch

    duplicate_id = UUID('00000000-0000-0000-0000-000000000012')

    class NoDatabaseWork:
        async def scalar(self, _statement):
            raise AssertionError('duplicate approval batch must be rejected before querying')

    with pytest.raises(HTTPException) as error:
        asyncio.run(approve_attendance_batch(
            AttendanceApprovalBatch(records=[
                {'user_id': duplicate_id, 'attendance_date': date(2027, 1, 2), 'approval_status': 'approved'},
                {'user_id': duplicate_id, 'attendance_date': date(2027, 1, 2), 'approval_status': 'rejected'},
            ]),
            claims={'id': '00000000-0000-0000-0000-000000000013', 'role': 'hr_lead'},
            db=NoDatabaseWork(),
        ))

    assert error.value.status_code == 400
    assert error.value.detail == 'Attendance approval records must be unique.'


def test_task_creation_rejects_unknown_candidate_before_database_insert():
    from backend.app.models import Candidate

    candidate_id = UUID('00000000-0000-0000-0000-000000000005')

    class FakeSession:
        async def get(self, model, _id):
            return None if model is Candidate else None

    async def task_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = task_database
    try:
        response = TestClient(app).post(
            '/api/v1/tasks',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'title': 'Call candidate', 'task_type': 'candidate_call', 'candidate_id': str(candidate_id)},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert response.json()['detail'] == 'Candidate not found.'


def test_communication_creation_rejects_unknown_client_before_database_insert():
    from backend.app.models import Client

    client_id = UUID('00000000-0000-0000-0000-000000000006')

    class FakeSession:
        async def get(self, model, _id):
            return None if model is Client else None

    async def communication_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = communication_database
    try:
        response = TestClient(app).post(
            '/api/v1/communications',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'client_id': str(client_id), 'channel': 'call', 'summary': 'Follow up'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert response.json()['detail'] == 'Client not found.'


@pytest.mark.parametrize('path', [
    '/api/v1/candidates/search',
    '/api/v1/resumes/00000000-0000-0000-0000-000000000001/content',
])
def test_private_candidate_and_resume_endpoints_reject_anonymous_access(path):
    response = TestClient(app).get(path)

    assert response.status_code == 401
    assert response.json()['detail'] == 'Authentication required.'


def test_candidate_search_rejects_unbounded_filter_input_at_api_boundary():
    response = TestClient(app).get(
        '/api/v1/candidates/search',
        headers={'Authorization': f'Bearer {token("admin")}'},
        params={'query': 'x' * 201},
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    ('method', 'path', 'role', 'payload', 'detail'),
    [
        ('get', '/api/users', 'hr_lead', None, 'Admin access required.'),
        ('post', '/api/users', 'hr_lead', {'username': 'new.user', 'full_name': 'New User', 'password': 'password', 'role': 'hr_executive'}, 'Admin access required.'),
        ('patch', '/api/users/00000000-0000-0000-0000-000000000002', 'hr_lead', {'password': 'password'}, 'Admin access required.'),
        ('delete', '/api/users/00000000-0000-0000-0000-000000000002', 'hr_lead', None, 'Admin access required.'),
        ('get', '/api/v1/audit-events', 'hr_lead', None, 'Admin access required.'),
        ('get', '/api/v1/presence', 'hr_lead', None, 'Admin access required.'),
        ('patch', '/api/v1/presence/00000000-0000-0000-0000-000000000002', 'hr_lead', {'status': 'ooo'}, 'Admin access required.'),
        ('get', '/api/v1/presence', 'hr_executive', None, 'Admin access required.'),
        ('get', '/api/v1/attendance', 'hr_executive', None, 'HR Lead access required.'),
        ('post', '/api/v1/attendance', 'hr_executive', {'user_id': '00000000-0000-0000-0000-000000000002', 'attendance_date': '2026-12-20', 'status': 'Present'}, 'Only Admin may use direct attendance overrides; HR Executives self-submit and HR Leads approve.'),
        ('post', '/api/v1/attendance', 'hr_lead', {'user_id': '00000000-0000-0000-0000-000000000002', 'attendance_date': '2026-12-20', 'status': 'Present'}, 'Only Admin may use direct attendance overrides; HR Executives self-submit and HR Leads approve.'),
        ('get', '/api/v1/team-command-centre', 'hr_executive', None, 'HR Lead access required.'),
        ('get', '/api/v1/reports/productivity', 'hr_executive', None, 'HR Lead access required.'),
        ('post', '/api/v1/roles', 'hr_executive', {'title': 'Recruiter'}, 'HR Lead access required.'),
        ('patch', '/api/v1/roles/00000000-0000-0000-0000-000000000002', 'hr_executive', {'title': 'Updated recruiter'}, 'HR Lead access required.'),
        ('delete', '/api/v1/roles/00000000-0000-0000-0000-000000000002', 'hr_executive', None, 'HR Lead access required.'),
        ('post', '/api/v1/clients', 'hr_executive', {'client_name': 'Restricted Client', 'onboarding_date': '2026-12-20'}, 'HR Lead access required.'),
        ('patch', '/api/v1/clients/00000000-0000-0000-0000-000000000002', 'hr_executive', {'client_name': 'Restricted Client'}, 'HR Lead access required.'),
        ('delete', '/api/v1/clients/00000000-0000-0000-0000-000000000002', 'hr_executive', None, 'HR Lead access required.'),
        ('post', '/api/v1/applications/00000000-0000-0000-0000-000000000002/assign', 'hr_executive', {'auto_assign': True}, 'HR Lead access required.'),
        ('get', '/api/v1/roles/00000000-0000-0000-0000-000000000002/matches', 'hr_executive', None, 'HR Lead access required.'),
        ('post', '/api/v1/resumes/reprocess-review', 'hr_executive', None, 'HR Lead access required.'),
    ],
)
def test_role_isolation_matrix_rejects_restricted_operations(method, path, role, payload, detail):
    request = getattr(TestClient(app), method)
    request_kwargs = {'headers': {'Authorization': f'Bearer {token(role)}'}}
    if payload is not None:
        request_kwargs['json'] = payload
    response = request(path, **request_kwargs)

    assert response.status_code == 403
    assert response.json()['detail'] == detail


def test_create_communication_persists_client_note_and_audit_event():
    from backend.app.models import Client, Communication

    client_id = UUID('00000000-0000-0000-0000-000000000020')
    communication_id = UUID('00000000-0000-0000-0000-000000000021')

    class FakeSession:
        def __init__(self):
            self.added = []

        async def get(self, model, _id):
            return Client(id=client_id, client_name='Client') if model is Client else None

        def add(self, item):
            self.added.append(item)

        async def flush(self):
            for item in self.added:
                if isinstance(item, Communication):
                    item.id = communication_id

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

    database = FakeSession()

    async def communication_database():
        yield database

    app.dependency_overrides[get_db] = communication_database
    try:
        response = TestClient(app).post(
            '/api/v1/communications',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={
                'client_id': str(client_id),
                'channel': 'call',
                'direction': 'outbound',
                'summary': 'Discussed interview feedback with client.',
                'external_reference': 'call-123',
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['id'] == str(communication_id)
    assert response.json()['client_id'] == str(client_id)
    assert response.json()['channel'] == 'call'
    assert any(item.__class__.__name__ == 'AuditEvent' for item in database.added)


def test_executive_communication_creation_rejects_unassigned_client_scope():
    from backend.app.models import Client

    client_id = UUID('00000000-0000-0000-0000-000000000022')

    class FakeSession:
        async def get(self, model, _id):
            return Client(id=client_id, client_name='Restricted Client') if model is Client else None

        async def scalar(self, _statement):
            return None

    async def communication_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = communication_database
    try:
        response = TestClient(app).post(
            '/api/v1/communications',
            headers={'Authorization': f'Bearer {token("hr_executive")}'},
            json={'client_id': str(client_id), 'channel': 'call', 'summary': 'Restricted client note'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 403
    assert response.json()['detail'] == 'You do not have access to this client.'


def test_create_communication_requires_candidate_or_client():
    response = TestClient(app).post(
        '/api/v1/communications',
        headers={'Authorization': f'Bearer {token("admin")}'},
        json={'channel': 'note', 'summary': 'Unlinked note'},
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'A candidate or client is required.'


def test_communication_history_limit_is_validated():
    response = TestClient(app).get(
        '/api/v1/communications?limit=0',
        headers={'Authorization': f'Bearer {token("admin")}'},
    )

    assert response.status_code == 422


def test_hr_lead_can_load_team_scope_without_access_to_full_user_management():
    class EmptyResult:
        def scalars(self):
            return self

        def all(self):
            return []

    class FakeSession:
        async def execute(self, _statement):
            return EmptyResult()

    async def team_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = team_database
    try:
        response = TestClient(app).get('/api/users?team=1', headers={'Authorization': f'Bearer {token("hr_lead")}'})
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json() == {'users': []}


def test_hr_executive_cannot_load_team_scope():
    response = TestClient(app).get('/api/users?team=1', headers={'Authorization': f'Bearer {token("hr_executive")}'})

    assert response.status_code == 403
    assert response.json()['detail'] == 'HR Lead access required.'


def test_manual_application_reuses_candidate_with_matching_email():
    from datetime import date
    from backend.app.models import Candidate, Role

    role_id = UUID('00000000-0000-0000-0000-000000000020')
    candidate_id = UUID('00000000-0000-0000-0000-000000000021')
    role = Role(id=role_id, title='Recruiter', received_date=date.today())
    candidate = Candidate(
        id=candidate_id,
        full_name='Existing Candidate',
        email='existing@example.com',
        email_normalized='existing@example.com',
        phone_normalized='919999999999',
        resume_fingerprint='b' * 64,
    )

    class FakeSession:
        def __init__(self):
            self.scalar_calls = 0

        async def get(self, model, _id):
            return role if model is Role else None

        async def scalar(self, _statement):
            self.scalar_calls += 1
            return candidate if self.scalar_calls == 1 else None

        def add(self, _item):
            return None

        async def flush(self):
            return None

        async def commit(self):
            return None

    async def manual_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = manual_database
    try:
        response = TestClient(app).post(
            '/api/v1/applications/manual',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={
                'role_id': str(role_id),
                'candidate_name': 'Existing Candidate',
                'candidate_email': 'EXISTING@example.com',
                'candidate_phone': '+91 999999999999',
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['candidate_id'] == str(candidate_id)


def test_manual_application_blocks_same_name_and_role_when_contacts_are_missing():
    from datetime import date
    from backend.app.models import Application, Candidate, Role

    role_id = UUID('00000000-0000-0000-0000-000000000022')
    candidate_id = UUID('00000000-0000-0000-0000-000000000023')
    role = Role(id=role_id, title='Recruiter', received_date=date.today())
    candidate = Candidate(id=candidate_id, full_name='No Contact Candidate', resume_fingerprint='c' * 64)
    existing_application = Application(candidate_id=candidate_id, role_id=role_id)

    class FakeSession:
        def __init__(self):
            self.scalar_calls = 0

        async def get(self, model, _id):
            return role if model is Role else None

        async def scalar(self, _statement):
            self.scalar_calls += 1
            return candidate if self.scalar_calls == 1 else existing_application

    async def manual_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = manual_database
    try:
        response = TestClient(app).post(
            '/api/v1/applications/manual',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'role_id': str(role_id), 'candidate_name': 'No Contact Candidate', 'status': 'Pending'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'This candidate has already been added for this role.'


def test_existing_resume_profile_can_be_linked_to_a_role_without_reuploading():
    from datetime import date
    from backend.app.models import Candidate, Resume, Role

    role_id = UUID('00000000-0000-0000-0000-000000000024')
    candidate_id = UUID('00000000-0000-0000-0000-000000000025')
    role = Role(id=role_id, title='Recruiter', received_date=date.today())
    candidate = Candidate(id=candidate_id, full_name='Resume Database Candidate', resume_fingerprint='d' * 64)
    candidate.resumes = [Resume(candidate_id=candidate_id, original_filename='candidate.pdf', storage_key='resumes/candidate.pdf', mime_type='application/pdf', size_bytes=10, fingerprint='e' * 64)]

    class FakeSession:
        def __init__(self):
            self.scalar_calls = 0

        async def get(self, model, _id):
            return role if model is Role else None

        async def scalar(self, _statement):
            self.scalar_calls += 1
            return candidate if self.scalar_calls == 1 else None

        def add(self, _item):
            return None

        async def flush(self):
            return None

        async def commit(self):
            return None

    async def profile_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = profile_database
    try:
        response = TestClient(app).post(
            '/api/v1/applications/from-profile',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'role_id': str(role_id), 'candidate_id': str(candidate_id), 'status': 'New'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['candidate_id'] == str(candidate_id)
    assert response.json()['resume_status'] == 'existing'


def test_client_submission_rejects_unknown_role_before_insert():
    from backend.app.models import Candidate, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000030')
    candidate = Candidate(id=candidate_id, resume_fingerprint='c' * 64)

    class FakeSession:
        async def scalar(self, _statement):
            return candidate

        async def get(self, model, _id):
            return None if model is Role else None

    async def submission_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = submission_database
    try:
        response = TestClient(app).post(
            '/api/v1/client-submissions',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={
                'candidate_id': str(candidate_id),
                'role_id': '00000000-0000-0000-0000-000000000031',
                'candidate_summary': 'Strong recruiter profile',
                'jd_shared': True,
                'interview_tips_shared': True,
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert response.json()['detail'] == 'Role not found.'


def test_client_submission_requires_both_client_sharing_confirmations():
    from backend.app.models import Candidate

    candidate_id = UUID('00000000-0000-0000-0000-000000000036')
    candidate = Candidate(id=candidate_id, resume_fingerprint='f' * 64)

    class FakeSession:
        async def scalar(self, _statement):
            return candidate

    async def submission_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = submission_database
    try:
        response = TestClient(app).post(
            '/api/v1/client-submissions',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'candidate_id': str(candidate_id), 'role_id': str(UUID('00000000-0000-0000-0000-000000000037')), 'candidate_summary': 'Candidate summary', 'jd_shared': True},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert response.json()['detail'] == 'Confirm that the JD and interview tips were shared before submitting the candidate.'


@pytest.mark.parametrize('unchecked_field', ['jd_shared', 'interview_tips_shared'])
def test_client_submission_rejects_each_unchecked_sharing_confirmation(unchecked_field):
    from backend.app.models import Candidate

    candidate_id = UUID('00000000-0000-0000-0000-000000000038')
    candidate = Candidate(id=candidate_id, resume_fingerprint='g' * 64)

    class FakeSession:
        async def scalar(self, _statement):
            return candidate

    async def submission_database():
        yield FakeSession()

    payload = {
        'candidate_id': str(candidate_id),
        'role_id': str(UUID('00000000-0000-0000-0000-000000000039')),
        'candidate_summary': 'Candidate summary',
        'jd_shared': True,
        'interview_tips_shared': True,
    }
    payload[unchecked_field] = False

    app.dependency_overrides[get_db] = submission_database
    try:
        response = TestClient(app).post(
            '/api/v1/client-submissions',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json=payload,
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert response.json()['detail'] == 'Confirm that the JD and interview tips were shared before submitting the candidate.'


def test_client_submission_rejects_resume_from_another_candidate():
    from backend.app.models import Candidate, Resume, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000032')
    role_id = UUID('00000000-0000-0000-0000-000000000033')
    resume_id = UUID('00000000-0000-0000-0000-000000000034')
    candidate = Candidate(id=candidate_id, resume_fingerprint='d' * 64)
    role = Role(id=role_id, title='Recruiter')
    resume = Resume(id=resume_id, candidate_id=UUID('00000000-0000-0000-0000-000000000035'), original_filename='other.pdf', storage_key='other.pdf', mime_type='application/pdf', size_bytes=10, fingerprint='e' * 64)

    class FakeSession:
        async def scalar(self, _statement):
            return candidate

        async def get(self, model, _id):
            if model is Role:
                return role
            if model is Resume:
                return resume
            return None

    async def submission_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = submission_database
    try:
        response = TestClient(app).post(
            '/api/v1/client-submissions',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'candidate_id': str(candidate_id), 'role_id': str(role_id), 'resume_id': str(resume_id), 'candidate_summary': 'Strong recruiter profile', 'jd_shared': True, 'interview_tips_shared': True},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert response.json()['detail'] == 'The selected resume does not belong to this candidate.'


def test_placement_rejects_client_that_does_not_match_role():
    from backend.app.models import Candidate, Client, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000036')
    role_id = UUID('00000000-0000-0000-0000-000000000037')
    role_client_id = UUID('00000000-0000-0000-0000-000000000038')
    selected_client_id = UUID('00000000-0000-0000-0000-000000000039')

    candidate = Candidate(id=candidate_id, resume_fingerprint='2' * 64)
    role = Role(id=role_id, client_id=role_client_id, title='Recruiter')
    selected_client = Client(id=selected_client_id, client_name='Wrong Client')

    class FakeSession:
        async def scalar(self, _statement):
            return candidate

        async def get(self, model, _id):
            if model is Role:
                return role
            if model is Client:
                return selected_client
            return None

    async def placement_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = placement_database
    try:
        response = TestClient(app).post(
            '/api/v1/placements',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'candidate_id': str(candidate_id), 'role_id': str(role_id), 'client_id': str(selected_client_id)},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 400
    assert response.json()['detail'] == 'The selected client does not match the role.'


def test_executive_placement_rejects_client_outside_assigned_scope():
    from backend.app.models import Candidate, Client, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000040')
    role_id = UUID('00000000-0000-0000-0000-000000000041')
    client_id = UUID('00000000-0000-0000-0000-000000000042')
    candidate = Candidate(id=candidate_id, resume_fingerprint='3' * 64)
    role = Role(id=role_id, title='Recruiter')
    client = Client(id=client_id, client_name='Restricted Client')
    scalar_calls = 0

    class FakeSession:
        async def scalar(self, _statement):
            nonlocal scalar_calls
            scalar_calls += 1
            if scalar_calls == 1:
                return candidate
            if scalar_calls == 2:
                return role
            return None

        async def get(self, model, _id):
            if model is Role:
                return role
            if model is Client:
                return client
            return None

    async def placement_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = placement_database
    try:
        response = TestClient(app).post(
            '/api/v1/placements',
            headers={'Authorization': f'Bearer {token("hr_executive")}'},
            json={'candidate_id': str(candidate_id), 'role_id': str(role_id), 'client_id': str(client_id)},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 403
    assert response.json()['detail'] == 'You do not have access to this client.'


def test_role_delete_rejects_linked_placement_history():
    from backend.app.models import Placement, Role

    role_id = UUID('00000000-0000-0000-0000-000000000045')
    role = Role(id=role_id, title='Recruiter')

    class FakeSession:
        async def get(self, model, _id):
            return role if model is Role else None

        async def scalar(self, statement):
            return 1 if 'placements' in str(statement) else 0

    async def role_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = role_database
    try:
        response = TestClient(app).delete(f'/api/v1/roles/{role_id}', headers={'Authorization': f'Bearer {token("admin")}'})
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert 'placements' in response.json()['detail']


def test_client_delete_rejects_linked_recruitment_history():
    from backend.app.models import Client

    client_id = UUID('00000000-0000-0000-0000-000000000043')
    client = Client(id=client_id, client_name='History Client')

    class FakeSession:
        async def get(self, model, _id):
            return client if model is Client else None

        async def scalar(self, statement):
            # The first count is roles; the second is client submissions.
            return 0 if 'roles' in str(statement) else 1

    async def client_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = client_database
    try:
        response = TestClient(app).delete(f'/api/v1/clients/{client_id}', headers={'Authorization': f'Bearer {token("admin")}'} )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert 'recruitment history' in response.json()['detail']


def test_role_update_rejects_clearing_client_after_application_history():
    from backend.app.models import Role

    role_id = UUID('00000000-0000-0000-0000-000000000046')
    role = Role(id=role_id, client_id=UUID('00000000-0000-0000-0000-000000000047'), title='Recruiter')

    class FakeSession:
        async def get(self, model, _id):
            return role if model is Role else None

        async def scalar(self, _statement):
            return 1

    async def role_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = role_database
    try:
        response = TestClient(app).patch(
            f'/api/v1/roles/{role_id}',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'client_id': None},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert 'cannot be moved' in response.json()['detail']


def test_hr_executive_cannot_submit_visible_candidate_to_unassigned_role():
    from backend.app.models import Candidate, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000048')
    role_id = UUID('00000000-0000-0000-0000-000000000049')
    candidate = Candidate(id=candidate_id, resume_fingerprint='3' * 64)
    role = Role(id=role_id, title='Recruiter')
    scalar_calls = 0

    class FakeSession:
        async def scalar(self, statement):
            nonlocal scalar_calls
            scalar_calls += 1
            return candidate if scalar_calls == 1 else None

        async def get(self, model, _id):
            return role if model is Role else None

    async def submission_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = submission_database
    try:
        response = TestClient(app).post(
            '/api/v1/client-submissions',
            headers={'Authorization': f'Bearer {token("hr_executive")}'},
            json={'candidate_id': str(candidate_id), 'role_id': str(role_id), 'candidate_summary': 'Candidate summary', 'jd_shared': True, 'interview_tips_shared': True},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 403
    assert response.json()['detail'] == 'You do not have access to this role.'


def test_hr_executive_cannot_create_manual_application_for_unassigned_role():
    from backend.app.models import Role

    role_id = UUID('00000000-0000-0000-0000-000000000050')
    role = Role(id=role_id, title='Recruiter')

    class FakeSession:
        async def get(self, model, _id):
            return role if model is Role else None

        async def scalar(self, _statement):
            return None

    async def submission_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = submission_database
    try:
        response = TestClient(app).post(
            '/api/v1/applications/manual',
            headers={'Authorization': f'Bearer {token("hr_executive")}'},
            json={
                'role_id': str(role_id),
                'candidate_name': 'Candidate',
                'candidate_email': 'candidate@example.com',
                'candidate_phone': '1234567890',
                'status': 'New',
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 403
    assert response.json()['detail'] == 'You do not have access to this role.'


def test_role_intake_with_resume_creates_role_link_for_resume_profile(monkeypatch):
    from backend.app.models import Application, Candidate, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000056')
    role_id = UUID('00000000-0000-0000-0000-000000000057')
    candidate = Candidate(id=candidate_id, resume_fingerprint='6' * 64, extraction_status='queued')
    role = Role(id=role_id, title='Senior Recruiter')
    added = []

    async def fake_upload(_file, _claims, _db):
        return {'candidate_id': str(candidate_id), 'status': 'queued', 'duplicate': False}

    class FakeSession:
        async def get(self, model, _id):
            if model is Role:
                return role
            if model is Candidate:
                return candidate
            return None

        async def scalar(self, _statement):
            return None

        def add(self, item):
            added.append(item)

        async def flush(self):
            return None

        async def commit(self):
            return None

    async def intake_database():
        yield FakeSession()

    monkeypatch.setattr('backend.app.main.upload_resume', fake_upload)
    app.dependency_overrides[get_db] = intake_database
    try:
        response = TestClient(app).post(
            '/api/v1/applications/with-resume',
            headers={'Authorization': f'Bearer {token("admin")}'},
            files={'file': ('candidate.pdf', b'%PDF-1.7 synthetic resume', 'application/pdf')},
            data={'role_id': str(role_id), 'candidate_name': 'Resume Candidate', 'status': 'New'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    application = next(item for item in added if isinstance(item, Application))
    assert application.candidate_id == candidate_id
    assert application.role_id == role_id
    assert application.source == 'hr_lead'
    assert response.json()['resume_status'] == 'queued'


def test_submission_inherits_role_client_when_client_is_omitted():
    from backend.app.models import Candidate, ClientSubmission, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000050')
    role_id = UUID('00000000-0000-0000-0000-000000000051')
    client_id = UUID('00000000-0000-0000-0000-000000000052')
    candidate = Candidate(id=candidate_id, resume_fingerprint='4' * 64)
    role = Role(id=role_id, client_id=client_id, title='Recruiter')
    added = []

    class FakeSession:
        async def scalar(self, _statement):
            return candidate

        async def get(self, model, _id):
            return role if model is Role else None

        def add(self, item):
            added.append(item)

        async def flush(self):
            return None

        async def commit(self):
            return None

    async def submission_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = submission_database
    try:
        response = TestClient(app).post(
            '/api/v1/client-submissions',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'candidate_id': str(candidate_id), 'role_id': str(role_id), 'candidate_summary': 'Candidate summary', 'jd_shared': True, 'interview_tips_shared': True},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert next(item for item in added if isinstance(item, ClientSubmission)).client_id == client_id


def test_placement_inherits_role_client_when_client_is_omitted():
    from backend.app.models import Candidate, Placement, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000053')
    role_id = UUID('00000000-0000-0000-0000-000000000054')
    client_id = UUID('00000000-0000-0000-0000-000000000055')
    candidate = Candidate(id=candidate_id, resume_fingerprint='5' * 64)
    role = Role(id=role_id, client_id=client_id, title='Recruiter')
    added = []
    scalar_calls = 0

    class FakeSession:
        async def scalar(self, _statement):
            nonlocal scalar_calls
            scalar_calls += 1
            return candidate if scalar_calls == 1 else None

        async def get(self, model, _id):
            return role if model is Role else None

        def add(self, item):
            added.append(item)

        async def flush(self):
            return None

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

    async def placement_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = placement_database
    try:
        response = TestClient(app).post(
            '/api/v1/placements',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'candidate_id': str(candidate_id), 'role_id': str(role_id)},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert next(item for item in added if isinstance(item, Placement)).client_id == client_id


def test_candidate_profile_edit_rejects_duplicate_email_or_phone():
    from backend.app.models import Candidate, CandidateEvent

    candidate_id = UUID('00000000-0000-0000-0000-000000000040')
    existing_id = UUID('00000000-0000-0000-0000-000000000041')
    candidate = Candidate(id=candidate_id, resume_fingerprint='f' * 64)
    duplicate = Candidate(id=existing_id, email_normalized='taken@example.com', resume_fingerprint='1' * 64)

    class FakeSession:
        async def scalar(self, statement):
            # First call resolves the visible candidate; the next call checks duplicates.
            return candidate if 'candidates.email_normalized' not in str(statement) else duplicate

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

        def add(self, _item):
            return None

    async def candidate_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = candidate_database
    try:
        response = TestClient(app).patch(
            f'/api/v1/candidates/{candidate_id}',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'email': 'taken@example.com'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'Another candidate already uses that email or phone number.'


def test_admin_user_creation_maps_database_username_race_to_conflict():
    from sqlalchemy.exc import IntegrityError

    class FakeSession:
        async def scalar(self, _statement):
            return None

        def add(self, _item):
            return None

        async def flush(self):
            raise IntegrityError('duplicate username', {}, Exception('unique violation'))

        async def rollback(self):
            return None

    async def duplicate_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = duplicate_database
    try:
        response = TestClient(app).post(
            '/api/users',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'username': 'same.user', 'full_name': 'Same User', 'password': 'password', 'role': 'hr_executive'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'That username is already in use.'


def test_admin_user_creation_rejects_case_variant_of_existing_username():
    from backend.app.models import StaffUser

    existing = StaffUser(
        id=UUID('00000000-0000-0000-0000-000000000010'),
        username='admin',
        full_name='Admin',
        password_hash='hash',
        role='admin',
    )

    class ExistingUserSession:
        async def scalar(self, _statement):
            return existing

    async def existing_user_database():
        yield ExistingUserSession()

    app.dependency_overrides[get_db] = existing_user_database
    try:
        response = TestClient(app).post(
            '/api/users',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={'username': ' ADMIN ', 'full_name': 'Second Admin', 'password': 'password', 'role': 'hr_executive'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'That username is already in use.'


def test_admin_user_creation_rejects_blank_full_name_before_database_access():
    response = TestClient(app).post(
        '/api/users',
        headers={'Authorization': f'Bearer {token("admin")}'},
        json={'username': 'named.user', 'full_name': '   ', 'password': 'password', 'role': 'hr_executive'},
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'Full name is required.'


def test_role_matching_rejects_executive_before_database_access():
    response = TestClient(app).get('/api/v1/roles/00000000-0000-0000-0000-000000000001/matches', headers={'Authorization': f'Bearer {token("hr_executive")}'})

    assert response.status_code == 403
    assert response.json()['detail'] == 'HR Lead access required.'


def test_clearing_application_assignment_returns_assigned_status_to_new(monkeypatch):
    from backend.app.main import assign_application
    from backend.app.models import Application, Candidate, Role
    from backend.app.schemas import ApplicationAssignment

    application_id = UUID('00000000-0000-0000-0000-000000000050')
    candidate_id = UUID('00000000-0000-0000-0000-000000000051')
    role_id = UUID('00000000-0000-0000-0000-000000000052')
    application = Application(
        id=application_id,
        candidate_id=candidate_id,
        role_id=role_id,
        status='Assigned',
        assigned_to=UUID('00000000-0000-0000-0000-000000000053'),
    )
    candidate = Candidate(id=candidate_id, full_name='Candidate', resume_fingerprint='5' * 64)
    role = Role(id=role_id, title='Recruiter')

    class FakeSession:
        async def get(self, model, entity_id):
            return {
                Application: application,
                Candidate: candidate,
                Role: role,
            }.get(model)

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

    async def no_event(*_args, **_kwargs):
        return None

    monkeypatch.setattr('backend.app.main.record_candidate_event', no_event)
    monkeypatch.setattr('backend.app.main.write_audit', no_event)

    result = asyncio.run(assign_application(
        application_id,
        ApplicationAssignment(),
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'admin'},
        FakeSession(),
    ))

    assert application.assigned_to is None
    assert application.status == 'New'
    assert result['application']['status'] == 'New'


def test_auto_assignment_chooses_present_executive_with_lowest_active_load():
    from backend.app.main import choose_available_recruiter
    from backend.app.models import StaffAttendance, StaffUser

    busy_id = UUID('00000000-0000-0000-0000-000000000070')
    available_id = UUID('00000000-0000-0000-0000-000000000071')
    busy = StaffUser(
        id=busy_id,
        username='busy.exec',
        full_name='Busy Executive',
        password_hash='hash',
        role='hr_executive',
    )
    available = StaffUser(
        id=available_id,
        username='available.exec',
        full_name='Available Executive',
        password_hash='hash',
        role='hr_executive',
    )
    today = datetime.now(timezone.utc).date()

    class ScalarResult:
        def __init__(self, items):
            self.items = items

        def scalars(self):
            return self

        def all(self):
            return self.items

    class RowResult:
        def __init__(self, rows):
            self.rows = rows

        def all(self):
            return self.rows

    class FakeSession:
        def __init__(self):
            self.calls = 0

        async def execute(self, _statement):
            self.calls += 1
            if self.calls == 1:
                return ScalarResult([busy, available])
            if self.calls == 2:
                return ScalarResult([
                    StaffAttendance(user_id=busy_id, attendance_date=today, status='Present'),
                    StaffAttendance(user_id=available_id, attendance_date=today, status='Present'),
                ])
            return RowResult([(busy_id, 3), (available_id, 1)])

    selected = asyncio.run(choose_available_recruiter(FakeSession()))

    assert selected.id == available_id


def test_application_auto_assignment_updates_assignee_and_status(monkeypatch):
    from backend.app.main import assign_application
    from backend.app.models import Application, Candidate, Role, StaffAttendance, StaffUser
    from backend.app.schemas import ApplicationAssignment

    application_id = UUID('00000000-0000-0000-0000-000000000072')
    candidate_id = UUID('00000000-0000-0000-0000-000000000073')
    role_id = UUID('00000000-0000-0000-0000-000000000074')
    executive_id = UUID('00000000-0000-0000-0000-000000000075')
    application = Application(id=application_id, candidate_id=candidate_id, role_id=role_id, status='New')
    candidate = Candidate(id=candidate_id, full_name='Candidate', resume_fingerprint='6' * 64)
    candidate.resumes = []
    role = Role(id=role_id, title='Recruiter')
    executive = StaffUser(id=executive_id, username='available.exec', full_name='Available Executive', password_hash='hash', role='hr_executive')
    today = datetime.now(timezone.utc).date()

    class ScalarResult:
        def __init__(self, items):
            self.items = items

        def scalars(self):
            return self

        def all(self):
            return self.items

    class RowResult:
        def all(self):
            return []

    class FakeSession:
        def __init__(self):
            self.execute_calls = 0

        async def get(self, model, entity_id):
            return {
                Application: application,
                Candidate: candidate,
                Role: role,
            }.get(model)

        async def execute(self, _statement):
            self.execute_calls += 1
            if self.execute_calls == 1:
                return ScalarResult([executive])
            if self.execute_calls == 2:
                return ScalarResult([StaffAttendance(user_id=executive_id, attendance_date=today, status='Present')])
            return RowResult()

        async def commit(self):
            return None

        async def refresh(self, _item):
            return None

    async def no_event(*_args, **_kwargs):
        return None

    monkeypatch.setattr('backend.app.main.record_candidate_event', no_event)
    monkeypatch.setattr('backend.app.main.write_audit', no_event)

    result = asyncio.run(assign_application(
        application_id,
        ApplicationAssignment(auto_assign=True),
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_lead'},
        FakeSession(),
    ))

    assert application.assigned_to == executive_id
    assert application.status == 'Assigned'
    assert result['application']['assigned_name'] == 'Available Executive'


def test_auto_assignment_ignores_pending_attendance():
    from backend.app.main import choose_available_recruiter
    from backend.app.models import StaffAttendance, StaffUser

    executive_id = UUID('00000000-0000-0000-0000-000000000076')
    executive = StaffUser(id=executive_id, username='pending.exec', full_name='Pending Executive', password_hash='hash', role='hr_executive')
    today = datetime.now(timezone.utc).date()

    class ScalarResult:
        def __init__(self, items):
            self.items = items

        def scalars(self):
            return self

        def all(self):
            return self.items

    class RowResult:
        def all(self):
            return []

    class FakeSession:
        def __init__(self):
            self.calls = 0

        async def execute(self, _statement):
            self.calls += 1
            if self.calls == 1:
                return ScalarResult([executive])
            if self.calls == 2:
                statement = str(_statement)
                assert 'staff_attendance.approval_status' in statement
                assert _statement.compile().params.get('approval_status_1') == 'approved'
                return ScalarResult([])
            return RowResult()

    with pytest.raises(HTTPException, match='No available HR Executive'):
        asyncio.run(choose_available_recruiter(FakeSession()))


def test_executive_task_update_rejects_out_of_scope_linked_context(monkeypatch):
    from fastapi import HTTPException
    from backend.app.main import update_task
    from backend.app.models import RecruiterTask
    from backend.app.schemas import TaskUpdate

    task_id = UUID('00000000-0000-0000-0000-000000000060')
    task = RecruiterTask(
        id=task_id,
        title='Collect feedback',
        task_type='feedback_collection',
        assignee_id=UUID('00000000-0000-0000-0000-000000000001'),
        role_id=UUID('00000000-0000-0000-0000-000000000061'),
        status='Open',
    )

    class FakeSession:
        async def get(self, model, entity_id):
            return task

        async def scalar(self, _statement):
            return None

    with pytest.raises(HTTPException) as error:
        asyncio.run(update_task(
            task_id,
            TaskUpdate(status='Completed'),
            {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
            FakeSession(),
        ))

    assert error.value.status_code == 403
    assert error.value.detail == 'You do not have access to this task context.'


def test_executive_task_update_rejects_explicit_unassignment(monkeypatch):
    from fastapi import HTTPException
    from backend.app.main import update_task
    from backend.app.models import RecruiterTask
    from backend.app.schemas import TaskUpdate

    task_id = UUID('00000000-0000-0000-0000-000000000062')
    task = RecruiterTask(
        id=task_id,
        title='Call candidate',
        task_type='candidate_call',
        assignee_id=UUID('00000000-0000-0000-0000-000000000001'),
        status='Open',
    )

    class FakeSession:
        async def get(self, model, entity_id):
            return task

        async def scalar(self, _statement):
            return task

    with pytest.raises(HTTPException) as error:
        asyncio.run(update_task(
            task_id,
            TaskUpdate(assignee_id=None),
            {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
            FakeSession(),
        ))

    assert error.value.status_code == 403
    assert error.value.detail == 'You cannot reassign or unassign your own task.'


def test_notifications_requires_authentication():
    response = TestClient(app).get('/api/v1/notifications')

    assert response.status_code == 401


def test_admin_presence_override_writes_an_audit_event(monkeypatch):
    from backend.app import main
    from backend.app.models import StaffPresence, StaffUser

    user_id = UUID('00000000-0000-0000-0000-000000000070')
    user = StaffUser(id=user_id, username='team.member', full_name='Team Member', password_hash='hash', role='hr_executive')
    audit_calls = []

    async def capture_audit(_db, claims, action, entity_type, entity_id, metadata):
        audit_calls.append((claims, action, entity_type, entity_id, metadata))

    class FakeSession:
        def __init__(self):
            self.added = []

        async def get(self, model, entity_id):
            if model is StaffUser and entity_id == user_id:
                return user
            return None

        def add(self, item):
            self.added.append(item)

        async def commit(self):
            return None

        async def refresh(self, item):
            return None

    monkeypatch.setattr(main, 'write_audit', capture_audit)
    claims = {'id': str(UUID('00000000-0000-0000-0000-000000000001')), 'role': 'admin'}
    result = asyncio.run(main.update_presence(user_id, {'status': 'ooo'}, claims, FakeSession()))

    assert result['presence']['status'] == 'ooo'
    assert audit_calls == [(claims, 'presence.updated', 'staff_presence', user_id, {'status': 'ooo'})]


def test_public_resume_upload_rejects_oversized_encoded_body_before_decoding():
    from backend.app.main import settings

    encoded_limit = ((settings.max_resume_bytes + 2) // 3) * 4
    response = TestClient(app).post(
        '/api/careers/upload',
        json={
            'filename': 'resume.pdf',
            'content_type': 'application/pdf',
            'data': f"data:application/pdf;base64,{'A' * (encoded_limit + 1)}",
        },
    )

    assert response.status_code == 413
    assert response.json()['detail'] == 'Resume exceeds the configured size limit.'


def test_public_career_listing_is_fail_closed_when_rate_limit_blocks(monkeypatch):
    from fastapi import HTTPException

    async def blocked_rate_limit():
        raise HTTPException(status_code=429, detail='Too many requests.')

    app.dependency_overrides[public_career_rate_limit] = blocked_rate_limit
    try:
        response = TestClient(app).get('/api/careers')
    finally:
        app.dependency_overrides[public_career_rate_limit] = no_rate_limit

    assert response.status_code == 429
    assert response.json()['detail'] == 'Too many requests.'


def test_public_career_listing_applies_a_response_limit():
    from backend.app.main import public_career_roles

    class EmptyResult:
        def scalars(self):
            return self

        def all(self):
            return []

    class ListSession:
        def __init__(self):
            self.statement = None

        async def execute(self, statement):
            self.statement = str(statement)
            return EmptyResult()

    session = ListSession()
    result = asyncio.run(public_career_roles(limit=7, _=None, db=session))

    assert result == {'roles': []}
    assert 'LIMIT :param_' in session.statement


def test_public_resume_upload_validates_filename_before_decoding():
    response = TestClient(app).post(
        '/api/careers/upload',
        json={
            'filename': 'resume.exe',
            'content_type': 'application/pdf',
            'data': 'data:application/pdf;base64,not-valid-base64',
        },
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'Only PDF and DOCX resumes are supported.'


def test_public_resume_upload_rejects_duplicate_without_exposing_candidate_token():
    import base64
    from backend.app.models import Candidate

    class FakeSession:
        async def scalar(self, _statement):
            return Candidate(id=UUID('00000000-0000-0000-0000-000000000060'), resume_fingerprint='unused')

    async def duplicate_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = duplicate_database
    try:
        response = TestClient(app).post(
            '/api/careers/upload',
            json={
                'filename': 'resume.pdf',
                'content_type': 'application/pdf',
                'data': f"data:application/pdf;base64,{base64.b64encode(b'%PDF-1.7').decode()}",
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'This resume is already in the candidate database; please contact recruitment.'


def test_resume_preview_supports_private_byte_ranges(tmp_path, monkeypatch):
    from backend.app.main import settings
    from backend.app.models import Resume

    resume_id = UUID('00000000-0000-0000-0000-000000000010')
    candidate_id = UUID('00000000-0000-0000-0000-000000000011')
    (tmp_path / 'resume.pdf').write_bytes(b'%PDF-1.7 sample resume bytes')
    monkeypatch.setattr(settings, 'resume_storage_root', str(tmp_path))

    class FakeSession:
        async def scalar(self, _statement):
            return Resume(
                id=resume_id,
                candidate_id=candidate_id,
                original_filename='resume.pdf',
                storage_key='resume.pdf',
                mime_type='application/pdf',
                size_bytes=27,
                fingerprint='a' * 64,
            )

    async def resume_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = resume_database
    try:
        response = TestClient(app).get(
            f'/api/v1/resumes/{resume_id}/content',
            headers={'Authorization': f'Bearer {token("admin")}', 'Origin': 'https://truhyre.theclosinggap.net', 'Range': 'bytes=0-4'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 206
    assert response.content == b'%PDF-'
    assert response.headers['content-range'] == 'bytes 0-4/28'
    assert response.headers['accept-ranges'] == 'bytes'
    assert 'content-range' in response.headers['access-control-expose-headers'].lower()
    assert 'accept-ranges' in response.headers['access-control-expose-headers'].lower()


def test_executive_resume_preview_keeps_assigned_candidate_scope(tmp_path, monkeypatch):
    from backend.app.main import settings
    from backend.app.models import Resume

    resume_id = UUID('00000000-0000-0000-0000-000000000012')
    candidate_id = UUID('00000000-0000-0000-0000-000000000013')
    (tmp_path / 'assigned.pdf').write_bytes(b'%PDF-1.7 assigned resume')
    monkeypatch.setattr(settings, 'resume_storage_root', str(tmp_path))
    statement_text = []

    class FakeSession:
        async def scalar(self, statement):
            statement_text.append(str(statement))
            return Resume(
                id=resume_id,
                candidate_id=candidate_id,
                original_filename='assigned.pdf',
                storage_key='assigned.pdf',
                mime_type='application/pdf',
                size_bytes=24,
                fingerprint='b' * 64,
            )

    async def resume_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = resume_database
    try:
        response = TestClient(app).get(
            f'/api/v1/resumes/{resume_id}/content',
            headers={'Authorization': f'Bearer {token("hr_executive")}', 'Range': 'bytes=0-6'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 206
    assert response.content == b'%PDF-1.'
    assert 'owner_id' in statement_text[0]
    assert 'applications.assigned_to' in statement_text[0]


def test_executive_resume_preview_rejects_unassigned_candidate(tmp_path, monkeypatch):
    from backend.app.main import settings
    from backend.app.models import Resume

    resume_id = UUID('00000000-0000-0000-0000-000000000014')
    (tmp_path / 'private.pdf').write_bytes(b'%PDF-1.7 private resume')
    monkeypatch.setattr(settings, 'resume_storage_root', str(tmp_path))
    statement_text = []

    class FakeSession:
        async def scalar(self, statement):
            statement_text.append(str(statement))
            return None

    async def resume_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = resume_database
    try:
        response = TestClient(app).get(
            f'/api/v1/resumes/{resume_id}/content',
            headers={'Authorization': f'Bearer {token("hr_executive")}', 'Range': 'bytes=0-6'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 404
    assert response.json()['detail'] == 'Resume not found.'
    assert 'owner_id' in statement_text[0]
    assert 'applications.assigned_to' in statement_text[0]


def test_candidate_csv_import_rejects_oversized_file_without_truncating():
    from backend.app.main import settings

    response = TestClient(app).post(
        '/api/v1/import/candidates?dry_run=true',
        headers={'Authorization': f'Bearer {token("admin")}'},
        files={'file': ('candidates.csv', b'a' * (settings.max_resume_bytes + 1), 'text/csv')},
    )

    assert response.status_code == 413
    assert response.json()['detail'] == 'CSV import exceeds the configured size limit.'


def test_authenticated_resume_upload_returns_bad_request_for_unsupported_type():
    response = TestClient(app).post(
        '/api/v1/resumes',
        headers={'Authorization': f'Bearer {token("admin")}'},
        files={'upload': ('resume.exe', b'not-a-resume', 'application/octet-stream')},
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'Only PDF and DOCX resumes are supported.'


def test_authenticated_resume_upload_rejects_pdf_content_spoofing():
    response = TestClient(app).post(
        '/api/v1/resumes',
        headers={'Authorization': f'Bearer {token("admin")}'},
        files={'upload': ('resume.pdf', b'not a pdf', 'application/pdf')},
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'The uploaded file is not a valid PDF.'


def test_duplicate_resume_does_not_disclose_unassigned_candidate_id_to_executive():
    from fastapi import UploadFile
    from starlette.datastructures import Headers
    from backend.app.main import upload_resume
    from backend.app.models import Candidate

    existing = Candidate(id=UUID('00000000-0000-0000-0000-000000000059'), resume_fingerprint=hashlib.sha256(b'%PDF-1.7').hexdigest())

    class FakeSession:
        calls = 0

        async def scalar(self, _statement):
            self.calls += 1
            return existing if self.calls == 1 else None

    result = asyncio.run(upload_resume(
        UploadFile(filename='resume.pdf', file=io.BytesIO(b'%PDF-1.7'), headers=Headers({'content-type': 'application/pdf'})),
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
        FakeSession(),
    ))

    assert result['duplicate'] is True
    assert 'candidate_id' not in result


def test_resume_database_failure_removes_saved_artifact(monkeypatch, tmp_path):
    from fastapi import UploadFile
    from starlette.datastructures import Headers
    from backend.app.main import settings, upload_resume

    monkeypatch.setattr(settings, 'resume_storage_root', str(tmp_path))

    class FailingSession:
        async def scalar(self, _statement):
            return None

        def add(self, _item):
            return None

        async def flush(self):
            return None

        async def commit(self):
            raise RuntimeError('database commit failed')

        async def rollback(self):
            return None

    with pytest.raises(RuntimeError, match='database commit failed'):
        asyncio.run(upload_resume(
            UploadFile(filename='resume.pdf', file=io.BytesIO(b'%PDF-1.7 sample'), headers=Headers({'content-type': 'application/pdf'})),
            {'id': '00000000-0000-0000-0000-000000000001', 'role': 'admin'},
            FailingSession(),
        ))

    assert list(tmp_path.rglob('*')) == []


def test_public_resume_duplicate_race_returns_conflict_and_removes_artifact(monkeypatch, tmp_path):
    import base64
    from fastapi import HTTPException
    from sqlalchemy.exc import IntegrityError
    from backend.app.main import public_career_upload, settings
    from backend.app.schemas import PublicResumeUpload

    monkeypatch.setattr(settings, 'resume_storage_root', str(tmp_path))

    class DuplicateSession:
        async def scalar(self, _statement):
            return None

        def add(self, _item):
            return None

        async def flush(self):
            return None

        async def commit(self):
            raise IntegrityError('duplicate resume', {}, Exception('unique violation'))

        async def rollback(self):
            return None

    payload = PublicResumeUpload(
        filename='resume.pdf',
        content_type='application/pdf',
        data=f"data:application/pdf;base64,{base64.b64encode(b'%PDF-1.7 sample').decode()}",
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(public_career_upload(payload, None, DuplicateSession()))

    assert error.value.status_code == 409
    assert error.value.detail == 'This resume is already in the candidate database; please contact recruitment.'
    assert list(tmp_path.rglob('*')) == []


def test_resume_storage_failure_rolls_back_flushed_candidate(monkeypatch):
    from fastapi import UploadFile
    from starlette.datastructures import Headers
    from backend.app.main import upload_resume

    rolled_back = []

    async def failing_save_resume(_upload, _candidate_id):
        raise OSError('resume volume unavailable')

    monkeypatch.setattr('backend.app.main.save_resume', failing_save_resume)

    class StorageFailureSession:
        async def scalar(self, _statement):
            return None

        def add(self, _item):
            return None

        async def flush(self):
            return None

        async def rollback(self):
            rolled_back.append(True)

    with pytest.raises(OSError, match='resume volume unavailable'):
        asyncio.run(upload_resume(
            UploadFile(filename='resume.pdf', file=io.BytesIO(b'%PDF-1.7 sample'), headers=Headers({'content-type': 'application/pdf'})),
            {'id': '00000000-0000-0000-0000-000000000001', 'role': 'admin'},
            StorageFailureSession(),
        ))

    assert rolled_back == [True]


def test_resume_capacity_failure_returns_service_unavailable_and_rolls_back(monkeypatch):
    from fastapi import HTTPException, UploadFile
    from starlette.datastructures import Headers
    from backend.app.main import upload_resume
    from backend.app.services.storage import ResumeStorageCapacityError

    rolled_back = []

    async def failing_save_resume(_upload, _candidate_id):
        raise ResumeStorageCapacityError('Resume storage is below the configured free-space safety threshold.')

    monkeypatch.setattr('backend.app.main.save_resume', failing_save_resume)

    class StorageCapacitySession:
        async def scalar(self, _statement):
            return None

        def add(self, _item):
            return None

        async def flush(self):
            return None

        async def rollback(self):
            rolled_back.append(True)

    with pytest.raises(HTTPException) as error:
        asyncio.run(upload_resume(
            UploadFile(filename='resume.pdf', file=io.BytesIO(b'%PDF-1.7 sample'), headers=Headers({'content-type': 'application/pdf'})),
            {'id': '00000000-0000-0000-0000-000000000001', 'role': 'admin'},
            StorageCapacitySession(),
        ))

    assert error.value.status_code == 503
    assert 'below the configured free-space safety threshold' in error.value.detail
    assert rolled_back == [True]


def test_resume_queue_failure_marks_candidate_for_review(monkeypatch):
    from fastapi import HTTPException
    from backend.app.main import enqueue_resume_processing, process_resume
    from backend.app.models import Candidate, CandidateEvent

    candidate = Candidate(id=UUID('00000000-0000-0000-0000-000000000050'), resume_fingerprint='2' * 64)
    commits = []
    events = []

    class FakeSession:
        def add(self, item):
            events.append(item)

        async def commit(self):
            commits.append(True)

    monkeypatch.setattr(process_resume, 'delay', lambda *_args: (_ for _ in ()).throw(RuntimeError('redis unavailable')))
    with pytest.raises(HTTPException) as error:
        asyncio.run(enqueue_resume_processing(FakeSession(), candidate, 'candidate/original.pdf'))

    assert error.value.status_code == 503
    assert candidate.extraction_status == 'failed'
    assert candidate.extraction_review_required is True
    assert [event.event_type for event in events if isinstance(event, CandidateEvent)] == ['resume.processing_queue_failed']
    assert commits == [True]


def test_failed_resume_can_be_retried_by_hr(monkeypatch, tmp_path):
    from backend.app.main import process_resume, settings
    from backend.app.models import Candidate, Resume

    candidate_id = UUID('00000000-0000-0000-0000-000000000051')
    resume_id = UUID('00000000-0000-0000-0000-000000000052')
    candidate = Candidate(id=candidate_id, extraction_status='failed', extraction_review_required=True, resume_fingerprint='3' * 64)
    resume = Resume(id=resume_id, candidate_id=candidate_id, original_filename='resume.pdf', storage_key='candidate/original.pdf', mime_type='application/pdf', size_bytes=10, fingerprint='4' * 64)
    resume.candidate = candidate
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'%PDF-1.7')
    monkeypatch.setattr(settings, 'resume_storage_root', str(tmp_path))
    queued = []

    class FakeSession:
        async def scalar(self, _statement):
            return resume

        def add(self, _item):
            return None

        async def commit(self):
            return None

    def enqueue(candidate_id_value, storage_key):
        queued.append((candidate_id_value, storage_key))

    monkeypatch.setattr(process_resume, 'delay', enqueue)
    async def resume_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = resume_database
    try:
        response = TestClient(app).post(
            f'/api/v1/resumes/{resume_id}/retry',
            headers={'Authorization': f'Bearer {token("admin")}'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['status'] == 'queued'
    assert candidate.extraction_status == 'queued'
    assert queued == [(str(candidate_id), 'candidate/original.pdf')]


def test_queued_resume_cannot_be_retried_twice():
    from backend.app.models import Candidate, Resume

    candidate_id = UUID('00000000-0000-0000-0000-000000000053')
    resume_id = UUID('00000000-0000-0000-0000-000000000054')
    candidate = Candidate(id=candidate_id, extraction_status='queued', resume_fingerprint='5' * 64)
    resume = Resume(id=resume_id, candidate_id=candidate_id, original_filename='resume.pdf', storage_key='candidate/original.pdf', mime_type='application/pdf', size_bytes=10, fingerprint='6' * 64)
    resume.candidate = candidate

    class FakeSession:
        async def scalar(self, _statement):
            return resume

    async def resume_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = resume_database
    try:
        response = TestClient(app).post(
            f'/api/v1/resumes/{resume_id}/retry',
            headers={'Authorization': f'Bearer {token("admin")}'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'Only failed resumes can be retried.'


def test_review_required_resume_can_be_reprocessed_with_explicit_flag(monkeypatch, tmp_path):
    from backend.app.main import process_resume, settings
    from backend.app.models import Candidate, Resume

    candidate_id = UUID('00000000-0000-0000-0000-000000000055')
    resume_id = UUID('00000000-0000-0000-0000-000000000056')
    candidate = Candidate(id=candidate_id, extraction_status='complete', extraction_review_required=True, resume_fingerprint='7' * 64)
    resume = Resume(id=resume_id, candidate_id=candidate_id, original_filename='Harshinder 2.pdf', storage_key='candidate/original.pdf', mime_type='application/pdf', size_bytes=10, fingerprint='8' * 64)
    resume.candidate = candidate
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'%PDF-1.7')
    monkeypatch.setattr(settings, 'resume_storage_root', str(tmp_path))
    queued = []

    class FakeSession:
        async def scalar(self, _statement):
            return resume

        def add(self, _item):
            return None

        async def commit(self):
            return None

    monkeypatch.setattr(process_resume, 'delay', lambda candidate_id_value, storage_key: queued.append((candidate_id_value, storage_key)))

    async def resume_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = resume_database
    try:
        response = TestClient(app).post(
            f'/api/v1/resumes/{resume_id}/retry?reprocess_review=true',
            headers={'Authorization': f'Bearer {token("admin")}'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['status'] == 'queued'
    assert candidate.extraction_status == 'queued'
    assert queued == [(str(candidate_id), 'candidate/original.pdf')]


def test_hr_lead_can_queue_a_bounded_review_reprocessing_batch(monkeypatch, tmp_path):
    from backend.app.main import process_resume, settings
    from backend.app.models import Candidate, Resume

    candidate_id = UUID('00000000-0000-0000-0000-000000000057')
    resume_id = UUID('00000000-0000-0000-0000-000000000058')
    candidate = Candidate(id=candidate_id, extraction_status='complete', extraction_review_required=True, resume_fingerprint='9' * 64)
    resume = Resume(id=resume_id, candidate_id=candidate_id, original_filename='Harshinder 2.pdf', storage_key='candidate/original.pdf', mime_type='application/pdf', size_bytes=10, fingerprint='a' * 64)
    resume.candidate = candidate
    (tmp_path / 'candidate').mkdir()
    (tmp_path / 'candidate' / 'original.pdf').write_bytes(b'%PDF-1.7')
    monkeypatch.setattr(settings, 'resume_storage_root', str(tmp_path))
    queued = []

    class FakeResult:
        def scalars(self):
            return self

        def all(self):
            return [resume]

    class FakeSession:
        async def execute(self, _statement):
            return FakeResult()

        def add(self, _item):
            return None

        async def commit(self):
            return None

    monkeypatch.setattr(process_resume, 'delay', lambda candidate_id_value, storage_key: queued.append((candidate_id_value, storage_key)))

    async def resume_database():
        yield FakeSession()

    app.dependency_overrides[get_db] = resume_database
    try:
        response = TestClient(app).post(
            '/api/v1/resumes/reprocess-review?limit=1',
            headers={'Authorization': f'Bearer {token("admin")}'},
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['queued'] == 1
    assert candidate.extraction_status == 'queued'
    assert queued == [(str(candidate_id), 'candidate/original.pdf')]


def test_bulk_resume_upload_rejects_too_many_files_before_database_access():
    from backend.app.main import settings

    files = [('uploads', (f'resume-{index}.pdf', b'%PDF-1.7', 'application/pdf')) for index in range(settings.max_bulk_resume_count + 1)]
    response = TestClient(app).post('/api/v1/resumes/bulk', headers={'Authorization': f'Bearer {token("admin")}'}, files=files)

    assert response.status_code == 413
    assert response.json()['detail'] == f'Bulk resume uploads are limited to {settings.max_bulk_resume_count} files per request.'


def test_bulk_resume_upload_reports_unexpected_file_failure_and_continues(monkeypatch):
    from fastapi import UploadFile
    from backend.app.main import upload_resumes_bulk

    calls = 0

    async def fake_upload_resume(_upload, _claims, _db):
        nonlocal calls
        calls += 1
        if calls == 1:
            raise RuntimeError('unexpected worker/database failure')
        return {'candidate_id': 'candidate-2', 'status': 'queued', 'duplicate': False}

    monkeypatch.setattr('backend.app.main.upload_resume', fake_upload_resume)
    result = asyncio.run(upload_resumes_bulk(
        [UploadFile(file=io.BytesIO(), filename='first.pdf'), UploadFile(file=io.BytesIO(), filename='second.pdf')],
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'admin'},
        object(),
    ))

    assert result['results'][0] == {'filename': 'first.pdf', 'error': 'Resume upload failed unexpectedly. HR can retry this file.'}
    assert result['results'][1]['status'] == 'queued'


def test_public_application_rejects_invalid_upload_token_before_database_access():
    response = TestClient(app).post(
        '/api/careers',
        json={
            'role_id': '00000000-0000-0000-0000-000000000001',
            'candidate_id': '00000000-0000-0000-0000-000000000002',
            'application_token': 'invalid-upload-token-that-is-long-enough',
            'candidate_name': 'Candidate',
            'candidate_email': 'candidate@example.com',
            'candidate_phone': '1234567890',
            'resume_url': 'https://api.example.test/resume',
        },
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'The resume upload token is invalid or expired.'


def test_public_application_rejects_expired_upload_token_before_database_access():
    expired_token = jwt.encode(
        {
            'sub': '00000000-0000-0000-0000-000000000002',
            'fingerprint': 'a' * 64,
            'purpose': 'career_application',
            'exp': datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        'test-secret-with-at-least-32-characters',
        algorithm='HS256',
    )
    response = TestClient(app).post(
        '/api/careers',
        json={
            'role_id': '00000000-0000-0000-0000-000000000001',
            'candidate_id': '00000000-0000-0000-0000-000000000002',
            'application_token': expired_token,
            'candidate_name': 'Candidate',
            'candidate_email': 'candidate@example.com',
            'candidate_phone': '1234567890',
            'resume_url': 'https://api.example.test/resume',
        },
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'The resume upload token is invalid or expired.'


def test_public_application_rejects_token_for_a_different_candidate():
    from backend.app.main import career_application_token
    from backend.app.models import Candidate

    candidate = Candidate(resume_fingerprint='a' * 64)
    candidate.id = '00000000-0000-0000-0000-000000000001'
    application_token = career_application_token(candidate)
    response = TestClient(app).post(
        '/api/careers',
        json={
            'role_id': '00000000-0000-0000-0000-000000000001',
            'candidate_id': '00000000-0000-0000-0000-000000000002',
            'application_token': application_token,
            'candidate_name': 'Candidate',
            'candidate_email': 'candidate@example.com',
            'candidate_phone': '1234567890',
            'resume_url': 'https://api.example.test/resume',
        },
    )

    assert response.status_code == 400
    assert response.json()['detail'] == 'The application is not linked to this resume upload.'


def test_public_application_rejects_identity_mismatch_for_existing_candidate():
    from backend.app.main import career_application_token
    from backend.app.models import Candidate, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000061')
    role_id = UUID('00000000-0000-0000-0000-000000000062')
    candidate = Candidate(
        id=candidate_id,
        full_name='Existing Candidate',
        email='existing@example.com',
        email_normalized='existing@example.com',
        phone='1111111111',
        phone_normalized='1111111111',
        extraction_status='processed',
        resume_fingerprint='b' * 64,
    )
    role = Role(id=role_id, title='Recruiter', status='Open')

    class FakeSession:
        def __init__(self):
            self.added = []

        async def get(self, model, identifier):
            if model is Candidate and identifier == candidate_id:
                return candidate
            if model is Role and identifier == role_id:
                return role
            return None

        async def scalar(self, _statement):
            return None

        def add(self, item):
            self.added.append(item)

        async def flush(self):
            return None

        async def commit(self):
            return None

    database = FakeSession()

    async def career_database():
        yield database

    app.dependency_overrides[get_db] = career_database
    try:
        response = TestClient(app).post(
            '/api/careers',
            json={
                'role_id': str(role_id),
                'candidate_id': str(candidate_id),
                'application_token': career_application_token(candidate),
                'candidate_name': 'Attacker',
                'candidate_email': 'attacker@example.com',
                'candidate_phone': '9999999999',
                'resume_url': 'https://api.example.test/resume',
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'This resume is already linked to another candidate identity.'


def test_public_application_accepts_valid_token_after_extraction_completes_without_identifiers():
    from backend.app.main import career_application_token
    from backend.app.models import Application, Candidate, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000065')
    role_id = UUID('00000000-0000-0000-0000-000000000066')
    candidate = Candidate(
        id=candidate_id,
        full_name='Extracted Candidate',
        extraction_status='complete',
        resume_fingerprint='d' * 64,
    )
    role = Role(id=role_id, title='Recruiter', status='Open')

    class FakeSession:
        def __init__(self):
            self.added = []

        async def get(self, model, identifier):
            if model is Candidate and identifier == candidate_id:
                return candidate
            if model is Role and identifier == role_id:
                return role
            return None

        async def scalar(self, _statement):
            return None

        def add(self, item):
            self.added.append(item)

        async def flush(self):
            return None

        async def commit(self):
            return None

    database = FakeSession()

    async def career_database():
        yield database

    app.dependency_overrides[get_db] = career_database
    try:
        response = TestClient(app).post(
            '/api/careers',
            json={
                'role_id': str(role_id),
                'candidate_id': str(candidate_id),
                'application_token': career_application_token(candidate),
                'candidate_name': 'Applicant Name',
                'candidate_email': 'applicant@example.com',
                'candidate_phone': '9999999999',
                'resume_url': 'https://api.example.test/resume',
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 200
    assert response.json()['status'] == 'received'
    assert candidate.email_normalized == 'applicant@example.com'
    assert any(isinstance(item, Application) for item in database.added)


def test_public_application_concurrency_duplicate_returns_conflict():
    from sqlalchemy.exc import IntegrityError
    from backend.app.main import career_application_token
    from backend.app.models import Candidate, Role

    candidate_id = UUID('00000000-0000-0000-0000-000000000063')
    role_id = UUID('00000000-0000-0000-0000-000000000064')
    candidate = Candidate(id=candidate_id, extraction_status='queued', resume_fingerprint='c' * 64)
    role = Role(id=role_id, title='Recruiter', status='Open')

    class FakeSession:
        def __init__(self):
            self.rolled_back = False

        async def get(self, model, identifier):
            if model is Candidate and identifier == candidate_id:
                return candidate
            if model is Role and identifier == role_id:
                return role
            return None

        async def scalar(self, _statement):
            return None

        def add(self, _item):
            return None

        async def flush(self):
            raise IntegrityError('duplicate application', {}, Exception('unique violation'))

        async def rollback(self):
            self.rolled_back = True

    session = FakeSession()

    async def career_database():
        yield session

    app.dependency_overrides[get_db] = career_database
    try:
        response = TestClient(app).post(
            '/api/careers',
            json={
                'role_id': str(role_id),
                'candidate_id': str(candidate_id),
                'application_token': career_application_token(candidate),
                'candidate_name': 'Candidate',
                'candidate_email': 'candidate@example.com',
                'candidate_phone': '1234567890',
                'resume_url': 'https://api.example.test/resume',
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'This candidate has already applied for this role.'
    assert session.rolled_back is True


def test_manual_application_concurrency_duplicate_returns_conflict():
    from sqlalchemy.exc import IntegrityError
    from backend.app.models import Role

    role_id = UUID('00000000-0000-0000-0000-000000000065')
    role = Role(id=role_id, title='Recruiter', status='Open')

    class FakeSession:
        def __init__(self):
            self.flushes = 0
            self.rolled_back = False

        async def get(self, model, identifier):
            return role if model is Role and identifier == role_id else None

        async def scalar(self, _statement):
            return None

        def add(self, _item):
            return None

        async def flush(self):
            self.flushes += 1
            if self.flushes == 2:
                raise IntegrityError('duplicate application', {}, Exception('unique violation'))

        async def rollback(self):
            self.rolled_back = True

    session = FakeSession()

    async def manual_database():
        yield session

    app.dependency_overrides[get_db] = manual_database
    try:
        response = TestClient(app).post(
            '/api/v1/applications/manual',
            headers={'Authorization': f'Bearer {token("admin")}'},
            json={
                'role_id': str(role_id),
                'candidate_name': 'Candidate',
                'candidate_email': 'candidate@example.com',
                'candidate_phone': '1234567890',
            },
        )
    finally:
        app.dependency_overrides[get_db] = no_database

    assert response.status_code == 409
    assert response.json()['detail'] == 'This candidate has already been added for this role.'
    assert session.rolled_back is True
