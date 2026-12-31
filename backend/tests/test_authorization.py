import os

os.environ.setdefault('DATABASE_URL', 'postgresql+asyncpg://test:test@localhost/test')
os.environ.setdefault('JWT_SECRET', 'test-secret-with-at-least-32-characters')
import pytest
from fastapi import HTTPException
from fastapi.routing import APIRoute
from sqlalchemy import select

from backend.app.services.authorization import ensure_admin, ensure_hr, restrict_candidate_or_unlinked_scope, restrict_candidate_scope, restrict_client_scope, restrict_communication_scope, restrict_role_scope, restrict_task_scope
from backend.app.main import app, serialize_client, serialize_role
from backend.app.models import Candidate, Client, ClientSubmission, Communication, Placement, RecruiterTask, Role


@pytest.mark.parametrize('role', ['admin', 'hr_lead', 'hr_executive'])
def test_hr_guard_allows_all_staff_roles(role):
    claims = {'id': '00000000-0000-0000-0000-000000000001', 'role': role}

    assert ensure_hr(claims) == claims


@pytest.mark.parametrize('role', ['hr_lead', 'hr_executive', 'anonymous'])
def test_admin_guard_rejects_non_admin_roles(role):
    with pytest.raises(HTTPException) as error:
        ensure_admin({'role': role})

    assert error.value.status_code == 403


def test_admin_guard_allows_only_admin():
    claims = {'role': 'admin'}

    assert ensure_admin(claims) == claims


def test_hr_guard_rejects_unknown_role():
    with pytest.raises(HTTPException) as error:
        ensure_hr({'role': 'anonymous'})

    assert error.value.status_code == 403


def test_every_api_route_is_explicitly_public_or_protected():
    """Prevent a new endpoint from silently bypassing the auth boundary."""
    public_routes = {
        ('GET', '/health'),
        ('GET', '/ready'),
        ('GET', '/api/health'),
        ('POST', '/api/auth/login'),
        ('GET', '/api/careers'),
        ('POST', '/api/careers'),
        ('POST', '/api/careers/upload'),
            ('POST', '/api/careers/upload-multipart'),
    }
    protected_dependency_names = {'require_hr', 'require_admin'}
    public_rate_limit_names = {'public_career_rate_limit', 'staff_login_rate_limit'}

    violations = []
    for route in app.routes:
        if not isinstance(route, APIRoute):
            continue
        dependency_names = {getattr(dependency.call, '__name__', '') for dependency in route.dependant.dependencies}
        for method in route.methods or set():
            if (method, route.path) in public_routes:
                expected = public_rate_limit_names if route.path.startswith('/api/careers') or route.path == '/api/auth/login' else set()
                if expected and not dependency_names.intersection(expected):
                    violations.append(f'{method} {route.path}: missing public rate limiter')
                continue
            if not dependency_names.intersection(protected_dependency_names):
                violations.append(f'{method} {route.path}: missing HR/Admin dependency')

    assert violations == []


def test_team_chat_write_has_its_own_burst_limit():
    route = next(route for route in app.routes if isinstance(route, APIRoute) and route.path == '/api/v1/chat' and 'POST' in (route.methods or set()))
    dependency_names = {getattr(dependency.call, '__name__', '') for dependency in route.dependant.dependencies}

    assert 'require_hr' in dependency_names
    assert 'internal_chat_rate_limit' in dependency_names


def test_executive_candidate_scope_contains_owner_and_assignment_paths():
    statement = restrict_candidate_scope(
        select(Candidate),
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
    )
    sql = str(statement)

    assert 'owner_id' in sql
    assert 'assigned_to' in sql


def test_lead_candidate_scope_is_not_narrowed_to_single_owner():
    statement = restrict_candidate_scope(select(Candidate), {'role': 'hr_lead'})

    assert statement.whereclause is None


def test_executive_related_scope_preserves_unlinked_rows_and_checks_candidate_access():
    statement = restrict_candidate_or_unlinked_scope(
        select(Candidate),
        Candidate.id,
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
    )
    sql = str(statement)

    assert 'IS NULL' in sql
    assert 'owner_id' in sql
    assert 'assigned_to' in sql


def test_executive_role_scope_uses_assigned_applications():
    statement = restrict_role_scope(select(Role), {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'})

    assert 'applications.assigned_to' in str(statement)


def test_executive_client_scope_uses_assigned_roles():
    statement = restrict_client_scope(select(Client), {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'})

    sql = str(statement)
    assert 'roles.client_id' in sql
    assert 'applications.assigned_to' in sql


def test_executive_communication_scope_requires_visible_candidate_or_client():
    statement = restrict_communication_scope(
        select(Communication).join(Candidate, Communication.candidate_id == Candidate.id),
        Communication.client_id,
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
    )
    sql = str(statement)

    assert 'owner_id' in sql
    assert 'applications.assigned_to' in sql
    assert 'roles.client_id' in sql


def test_executive_role_and_client_scopes_are_available_for_task_validation():
    role_statement = restrict_role_scope(select(Role).where(Role.id == '00000000-0000-0000-0000-000000000002'), {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'})
    client_statement = restrict_client_scope(select(Client).where(Client.id == '00000000-0000-0000-0000-000000000003'), {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'})

    assert 'applications.assigned_to' in str(role_statement)
    assert 'applications.assigned_to' in str(client_statement)


def test_executive_placement_scope_requires_candidate_and_assigned_role():
    statement = restrict_role_scope(
        restrict_candidate_scope(
            select(Placement).join(Candidate, Placement.candidate_id == Candidate.id).join(Role, Placement.role_id == Role.id),
            {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
        ),
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
    )
    sql = str(statement)
    assert 'owner_id' in sql
    assert 'roles.id IN' in sql


def test_executive_submission_scope_requires_candidate_and_assigned_role():
    statement = restrict_role_scope(
        restrict_candidate_scope(
            select(ClientSubmission).join(Candidate, ClientSubmission.candidate_id == Candidate.id).join(Role, ClientSubmission.role_id == Role.id),
            {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
        ),
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
    )
    sql = str(statement)
    assert 'owner_id' in sql
    assert 'roles.id IN' in sql


def test_executive_task_scope_keeps_unlinked_tasks_but_checks_all_linked_dimensions():
    statement = restrict_task_scope(
        select(RecruiterTask),
        RecruiterTask.candidate_id,
        RecruiterTask.role_id,
        RecruiterTask.client_id,
        {'id': '00000000-0000-0000-0000-000000000001', 'role': 'hr_executive'},
    )
    sql = str(statement)
    assert 'candidate_id IS NULL' in sql
    assert 'role_id IS NULL' in sql
    assert 'client_id IS NULL' in sql
    assert 'applications.assigned_to' in sql


def test_private_client_and_role_fields_can_be_redacted_for_executives():
    client = Client(client_name='Acme', contact_person='Private Contact', contact_email='private@example.com', contact_phone='555', notes='Private notes')
    role = Role(title='Recruiter', internal_notes='Private role notes')

    redacted_client = serialize_client(client, include_private=False)
    redacted_role = serialize_role(role, include_private=False)

    assert redacted_client['client_name'] == 'Acme'
    assert redacted_client['contact_email'] is None
    assert redacted_client['contact_phone'] is None
    assert redacted_client['notes'] is None
    assert redacted_role['internal_notes'] is None
