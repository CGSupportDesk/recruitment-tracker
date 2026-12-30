import pytest

from backend.scripts.cutover_preflight import APPLY_CONFIRMATION, validate_apply_confirmation, validate_cutover_targets, validate_database_url


def test_cutover_preflight_dry_run_does_not_require_write_confirmation():
    validate_apply_confirmation(False, None)


def test_cutover_preflight_requires_explicit_write_confirmation():
    with pytest.raises(SystemExit, match=f'CUTOVER_CONFIRM={APPLY_CONFIRMATION}'):
        validate_apply_confirmation(True, None)


def test_cutover_preflight_accepts_explicit_write_confirmation():
    validate_apply_confirmation(True, APPLY_CONFIRMATION)


def test_cutover_preflight_rejects_identical_write_targets():
    with pytest.raises(SystemExit, match='endpoints are identical'):
        validate_cutover_targets(True, 'postgresql://db.example:5432/truhyre', 'postgresql://db.example:5432/truhyre')


def test_cutover_preflight_rejects_identical_write_targets_with_mixed_asyncpg_schemes():
    with pytest.raises(SystemExit, match='endpoints are identical'):
        validate_cutover_targets(
            True,
            'postgresql+asyncpg://db.example:5432/truhyre',
            'postgresql://db.example:5432/truhyre',
        )


def test_cutover_preflight_rejects_identical_targets_with_implicit_default_port_and_trailing_slash():
    with pytest.raises(SystemExit, match='endpoints are identical'):
        validate_cutover_targets(
            True,
            'postgresql://db.example/truhyre/',
            'postgresql+asyncpg://db.example:5432/truhyre',
        )


def test_cutover_preflight_allows_distinct_write_targets():
    validate_cutover_targets(True, 'postgresql://neon.example:5432/truhyre', 'postgresql://oracle.example:5432/truhyre')


def test_cutover_preflight_rejects_non_postgres_source_urls():
    with pytest.raises(SystemExit, match='SOURCE_DATABASE_URL must be a PostgreSQL URL'):
        validate_database_url('mysql://db.example/truhyre', 'SOURCE_DATABASE_URL')


def test_cutover_preflight_rejects_urls_without_hostnames():
    with pytest.raises(SystemExit, match='TARGET_DATABASE_URL must be a PostgreSQL URL'):
        validate_database_url('postgresql:///truhyre', 'TARGET_DATABASE_URL')


def test_cutover_preflight_rejects_urls_without_database_names():
    with pytest.raises(SystemExit, match='TARGET_DATABASE_URL must include a database name'):
        validate_database_url('postgresql://db.example:5432', 'TARGET_DATABASE_URL')
