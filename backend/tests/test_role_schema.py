from backend.app.schemas import RoleCreate


def test_role_create_preserves_requested_status_for_frontend_contract():
    payload = RoleCreate(title='Backend Engineer', status='On Hold')

    assert payload.status == 'On Hold'
