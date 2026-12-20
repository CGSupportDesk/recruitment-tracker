import os

os.environ.setdefault('DATABASE_URL', 'postgresql+asyncpg://test:test@localhost/test')
os.environ.setdefault('JWT_SECRET', 'test-secret-with-at-least-32-characters')

from datetime import datetime, timezone
from uuid import uuid4

import jwt

from backend.app.main import issue_staff_token, settings, staff_payload
from backend.app.models import StaffUser


def test_staff_tokens_include_issued_at_and_expiry_claims():
    user = StaffUser(id=uuid4(), username='admin', full_name='Admin', password_hash='hash', role='admin', session_version=3)

    claims = jwt.decode(issue_staff_token(user), settings.jwt_secret, algorithms=['HS256'])

    assert claims['id'] == str(user.id)
    assert claims['iat'] <= int(datetime.now(timezone.utc).timestamp())
    assert claims['exp'] > claims['iat']
    assert claims['session_version'] == 3


def test_staff_payload_redacts_password_hash():
    user = StaffUser(id=uuid4(), username='admin', full_name='Admin', password_hash='bcrypt-secret', role='admin')

    payload = staff_payload(user)

    assert payload['username'] == 'admin'
    assert 'password_hash' not in payload
    assert 'password' not in payload
