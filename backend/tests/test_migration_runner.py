from pathlib import Path

from backend.scripts.cutover_preflight import asyncpg_database_url

import pytest

from backend.scripts.apply_migrations import migration_files, normalize_database_url


def test_normalize_database_url_accepts_runtime_asyncpg_scheme():
    assert normalize_database_url('postgresql+asyncpg://user:pass@db/truhyre') == 'postgresql://user:pass@db/truhyre'
    assert normalize_database_url('postgresql://user:pass@db/truhyre') == 'postgresql://user:pass@db/truhyre'


def test_normalize_database_url_rejects_unexpected_scheme():
    with pytest.raises(ValueError):
        normalize_database_url('mysql://user:pass@db/truhyre')


def test_migration_files_are_numeric_and_include_latest_indexes():
    files = migration_files(Path(__file__).parents[1] / 'migrations')

    assert files[0].name.startswith('001_')
    assert files[-1].name == '029_client_submission_sharing_checklist.sql'


def test_dry_run_documentation_keeps_schema_mutation_explicit():
    source = Path(__file__).parents[1].joinpath('scripts', 'apply_migrations.py').read_text(encoding='utf-8')

    assert 'if not ledger_exists and dry_run' in source


def test_migration_runner_serializes_concurrent_operators():
    source = Path(__file__).parents[1].joinpath('scripts', 'apply_migrations.py').read_text(encoding='utf-8')

    assert "pg_advisory_lock(hashtext('truhyre:schema-migrations'))" in source


def test_role_client_integrity_migration_fails_fast_on_orphans():
    source = Path(__file__).parents[1].joinpath('migrations', '017_role_client_integrity.sql').read_text(encoding='utf-8')

    assert 'orphaned role client_id values exist' in source


def test_cutover_preflight_accepts_sqlalchemy_asyncpg_urls():
    assert asyncpg_database_url('postgresql+asyncpg://user:pass@host/db') == 'postgresql://user:pass@host/db'
    assert asyncpg_database_url('postgresql://user:pass@host/db') == 'postgresql://user:pass@host/db'
    assert asyncpg_database_url('postgres://user:pass@host/db') == 'postgresql://user:pass@host/db'


def test_core_ownership_migration_checks_orphans_before_constraints():
    source = Path(__file__).parents[1].joinpath('migrations', '018_core_ownership_integrity.sql').read_text(encoding='utf-8')

    assert 'orphaned core ownership values exist' in source
    assert 'on delete restrict' in source.lower()
    assert source.lower().count('on delete restrict') >= 4


def test_client_reference_migration_checks_all_history_tables_before_constraints():
    source = Path(__file__).parents[1].joinpath('migrations', '019_client_reference_integrity.sql').read_text(encoding='utf-8')

    assert 'orphaned client_id values exist' in source
    for table in ('client_submissions', 'placements', 'recruiter_tasks', 'communications'):
        assert f'from {table}' in source
    assert source.lower().count('on delete restrict') >= 4


def test_staff_history_migration_protects_attendance_and_nulls_historical_attribution():
    source = Path(__file__).parents[1].joinpath('migrations', '020_staff_history_integrity.sql').read_text(encoding='utf-8')

    assert 'orphaned staff references exist' in source
    assert 'staff_attendance_user_id_fkey' in source
    assert 'on delete restrict' in source.lower()
    assert source.lower().count('on delete set null') >= 7


def test_role_history_migration_replaces_cascades_with_restrictive_constraints():
    source = Path(__file__).parents[1].joinpath('migrations', '021_role_history_integrity.sql').read_text(encoding='utf-8')

    assert 'orphaned role_id values exist' in source
    assert 'client_submissions_role_id_fkey' in source
    assert 'placements_role_id_fkey' in source
    assert source.lower().count('on delete restrict') >= 2
    assert "confdeltype = 'c'" in source


def test_production_api_image_contains_deployment_scripts():
    source = Path(__file__).parents[1].joinpath('Dockerfile').read_text(encoding='utf-8')

    assert 'COPY migrations ./migrations' in source
    assert 'COPY scripts ./scripts' in source
