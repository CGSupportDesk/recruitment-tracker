import asyncio

import pytest
from pydantic import ValidationError

from backend.app.main import append_extraction_warning, record_candidate_event, serialize_public_role
from backend.app.schemas import ApplicationUpdate, ManualApplicationCreate, RoleCreate, TaskUpdate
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


def test_duplicate_warning_preserves_existing_warning_text_and_marks_review():
    candidate = SimpleNamespace(extraction_warnings='Created from resume', extraction_review_required=False)

    append_extraction_warning(candidate, 'Possible duplicate candidate: candidate-2')

    assert 'Created from resume' in candidate.extraction_warnings
    assert 'Possible duplicate candidate: candidate-2' in candidate.extraction_warnings
    assert candidate.extraction_review_required is True


def test_task_status_rejects_unknown_values_used_by_command_centre_metrics():
    with pytest.raises(ValidationError):
        TaskUpdate(status='Done')


def test_manual_application_accepts_shared_date_for_oracle_parity():
    payload = ManualApplicationCreate(role_id='00000000-0000-0000-0000-000000000001', candidate_name='Candidate', date_shared='2026-10-01')

    assert payload.date_shared.isoformat() == '2026-10-01'


def test_candidate_event_payload_matches_oracle_jsonb_contract():
    added = []

    class FakeSession:
        def add(self, value):
            added.append(value)

    asyncio.run(record_candidate_event(FakeSession(), '00000000-0000-0000-0000-000000000001', 'application.created', {'role_id': 'role-1'}))

    assert added[0].payload == {'role_id': 'role-1'}
