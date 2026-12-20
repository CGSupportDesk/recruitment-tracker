from datetime import datetime, timezone
from uuid import uuid4

import jwt

from backend.app.main import issue_staff_token, settings
from backend.app.models import StaffUser


def test_staff_tokens_include_issued_at_and_expiry_claims():
    user = StaffUser(id=uuid4(), username='admin', full_name='Admin', password_hash='hash', role='admin')

    claims = jwt.decode(issue_staff_token(user), settings.jwt_secret, algorithms=['HS256'])

    assert claims['id'] == str(user.id)
    assert claims['iat'] <= int(datetime.now(timezone.utc).timestamp())
    assert claims['exp'] > claims['iat']
