import pytest

from backend.scripts.cutover_preflight import APPLY_CONFIRMATION, validate_apply_confirmation


def test_cutover_preflight_dry_run_does_not_require_write_confirmation():
    validate_apply_confirmation(False, None)


def test_cutover_preflight_requires_explicit_write_confirmation():
    with pytest.raises(SystemExit, match=f'CUTOVER_CONFIRM={APPLY_CONFIRMATION}'):
        validate_apply_confirmation(True, None)


def test_cutover_preflight_accepts_explicit_write_confirmation():
    validate_apply_confirmation(True, APPLY_CONFIRMATION)
