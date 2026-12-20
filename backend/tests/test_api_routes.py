import os

os.environ.setdefault('DATABASE_URL', 'postgresql+asyncpg://test:test@localhost/test')
os.environ.setdefault('JWT_SECRET', 'test-secret-with-at-least-32-characters')

import pytest

pytest.importorskip('celery')
import jwt
from fastapi.testclient import TestClient

from backend.app.db import get_db
from backend.app.main import app
from backend.app.services.rate_limit import public_career_rate_limit


async def no_database():
    yield None


app.dependency_overrides[get_db] = no_database


async def no_rate_limit():
    return None


app.dependency_overrides[public_career_rate_limit] = no_rate_limit


def token(role: str) -> str:
    return jwt.encode(
        {'id': '00000000-0000-0000-0000-000000000001', 'role': role},
        'test-secret-with-at-least-32-characters',
        algorithm='HS256',
    )


def test_health_is_public_and_identifies_oracle_service():
    response = TestClient(app).get('/health')

    assert response.status_code == 200
    assert response.json() == {'status': 'ok', 'service': 'truhyre-oracle-api'}


def test_retention_audit_requires_authentication():
    response = TestClient(app).get('/api/v1/retention/audit')

    assert response.status_code == 401


def test_retention_audit_rejects_non_admin_before_database_access():
    response = TestClient(app).get('/api/v1/retention/audit', headers={'Authorization': f'Bearer {token("hr_lead")}'})

    assert response.status_code == 403
    assert response.json()['detail'] == 'Admin access required.'


def test_role_matching_rejects_executive_before_database_access():
    response = TestClient(app).get('/api/v1/roles/00000000-0000-0000-0000-000000000001/matches', headers={'Authorization': f'Bearer {token("hr_executive")}'})

    assert response.status_code == 403
    assert response.json()['detail'] == 'HR Lead access required.'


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


def test_candidate_csv_import_rejects_oversized_file_without_truncating():
    from backend.app.main import settings

    response = TestClient(app).post(
        '/api/v1/import/candidates?dry_run=true',
        headers={'Authorization': f'Bearer {token("admin")}'},
        files={'file': ('candidates.csv', b'a' * (settings.max_resume_bytes + 1), 'text/csv')},
    )

    assert response.status_code == 413
    assert response.json()['detail'] == 'CSV import exceeds the configured size limit.'
