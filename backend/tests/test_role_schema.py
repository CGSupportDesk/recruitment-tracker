import pytest
from pydantic import ValidationError

from backend.app.main import serialize_public_role
from backend.app.schemas import ApplicationUpdate, RoleCreate
from types import SimpleNamespace


def test_role_create_preserves_requested_status_for_frontend_contract():
    payload = RoleCreate(title='Backend Engineer', status='On Hold')

    assert payload.status == 'On Hold'


def test_application_status_rejects_unknown_lifecycle_values():
    with pytest.raises(ValidationError):
        ApplicationUpdate(status='Made-up status')


def test_public_role_contract_uses_configured_openings_and_matching_fields():
    result = serialize_public_role(SimpleNamespace(
        id='role-1', title='Backend Engineer', location='Bengaluru', min_experience_years=4,
        required_skills='Python, SQL', qualifications='B.Tech', description='Build APIs', openings=3,
    ))

    assert result['openings'] == 3
    assert result['required_skills'] == 'Python, SQL'
    assert result['qualifications'] == 'B.Tech'
