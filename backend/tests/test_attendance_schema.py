from datetime import date
from uuid import uuid4

import pytest
from pydantic import ValidationError

pytest.importorskip('email_validator')

from backend.app.schemas import AttendanceUpsert


def test_attendance_schema_accepts_all_day_statuses():
    for status in ('Present', 'Absent', 'Half day - first half', 'Half day - second half', 'Leave'):
        payload = AttendanceUpsert(user_id=uuid4(), attendance_date=date(2026, 1, 1), status=status, remark='Approved leave' if status == 'Leave' else None)

        assert payload.status == status


def test_attendance_schema_rejects_unknown_status():
    with pytest.raises(ValidationError):
        AttendanceUpsert(user_id=uuid4(), attendance_date=date(2026, 1, 1), status='Working from home')
