import os

os.environ.setdefault('DATABASE_URL', 'postgresql+asyncpg://test:test@localhost/test')
os.environ.setdefault('JWT_SECRET', 'test-secret-with-at-least-32-characters')

import pytest

pytest.importorskip('celery')
import jwt
from fastapi.testclient import TestClient

from backend.app.db import get_db
from backend.app.main import app


async def no_database():
    yield None


app.dependency_overrides[get_db] = no_database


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
