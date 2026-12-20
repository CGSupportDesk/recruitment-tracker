from pathlib import Path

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
    assert files[-1].name == '013_candidate_filter_trigram_indexes.sql'
