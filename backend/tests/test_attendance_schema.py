from datetime import date
from uuid import uuid4

import pytest
from pydantic import ValidationError

pytest.importorskip('email_validator')

from backend.app.schemas import AttendanceApproval, AttendanceSelfUpsert, AttendanceUpsert


def test_attendance_schema_accepts_all_day_statuses():
    for status in ('Present', 'Absent', 'Half day - first half', 'Half day - second half', 'Leave'):
        payload = AttendanceUpsert(user_id=uuid4(), attendance_date=date(2026, 1, 1), status=status, remark='Approved leave' if status == 'Leave' else None)

        assert payload.status == status


def test_attendance_schema_rejects_unknown_status():
    with pytest.raises(ValidationError):
        AttendanceUpsert(user_id=uuid4(), attendance_date=date(2026, 1, 1), status='Working from home')


def test_self_attendance_requires_a_leave_remark():
    with pytest.raises(ValidationError):
        AttendanceSelfUpsert(attendance_date=date(2027, 1, 2), status='Leave', remark='   ')


def test_self_attendance_accepts_a_non_leave_without_a_remark():
    payload = AttendanceSelfUpsert(attendance_date=date(2027, 1, 2), status='Present', remark=None)

    assert payload.status == 'Present'
    assert payload.remark is None


def test_attendance_approval_restricts_the_decision_values():
    with pytest.raises(ValidationError):
        AttendanceApproval(user_id=uuid4(), attendance_date=date(2027, 1, 2), approval_status='pending')
