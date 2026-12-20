import pytest
from pydantic import ValidationError

from backend.app.schemas import ApplicationUpdate, RoleCreate


def test_role_create_preserves_requested_status_for_frontend_contract():
    payload = RoleCreate(title='Backend Engineer', status='On Hold')

    assert payload.status == 'On Hold'


def test_application_status_rejects_unknown_lifecycle_values():
    with pytest.raises(ValidationError):
        ApplicationUpdate(status='Made-up status')
