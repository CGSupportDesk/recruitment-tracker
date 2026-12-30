from pathlib import Path

from sqlalchemy.dialects import postgresql

from backend.app.services.search import candidate_search_query


def test_whitespace_search_filters_are_treated_as_empty():
    statement = candidate_search_query('   ', None, '  ', None, limit=None)

    assert statement.whereclause is None


def test_broad_search_prioritizes_named_profiles_before_review_required_rows():
    statement = candidate_search_query(None, None, None, None, limit=25)
    sql = str(statement.compile(dialect=postgresql.dialect())).lower()

    assert 'candidates.extraction_review_required' in sql
    assert 'candidates.full_name asc' in sql
    assert 'candidates.created_at desc' in sql
    assert ' ~ ' not in sql


def test_keyword_search_keeps_full_text_filter_and_rank_ordering():
    statement = candidate_search_query('python engineer', None, None, None, limit=25)
    sql = str(statement.compile(dialect=postgresql.dialect()))

    assert 'search_document @@ plainto_tsquery' in sql
    assert 'ts_rank(search_document' in sql
    assert 'candidates.extraction_review_required' in sql.lower()
    assert 'coalesce(candidates.full_name' in sql.lower()
    assert 'LIMIT' in sql

    order_by = sql.lower().split('order by', 1)[1]
    assert order_by.index('ts_rank(search_document') < order_by.index('candidates.extraction_review_required')


def test_keyword_search_prioritizes_exact_profile_fields_in_rank_ordering():
    statement = candidate_search_query('python engineer', None, None, None, limit=25)
    sql = str(statement.compile(dialect=postgresql.dialect()))

    assert 'CASE WHEN (candidates.full_name' in sql
    assert 'candidates.job_titles' in sql
    assert 'candidates.skills' in sql
    assert 'candidates.experience_years' in sql
    assert 'candidates.location' in sql


def test_text_only_search_uses_full_text_without_unindexed_substring_fallbacks():
    statement = candidate_search_query('python engineer', None, None, None, limit=25, text_only=True)
    sql = str(statement.compile(dialect=postgresql.dialect()))

    assert 'search_document @@ plainto_tsquery' in sql
    assert 'ILIKE' not in sql


def test_role_filter_matches_linked_and_resume_only_profiles_for_role_specific_search():
    statement = candidate_search_query(None, 'role-123', None, None, limit=None)
    sql = str(statement.compile(dialect=postgresql.dialect())).lower()

    assert 'exists (select applications.id' in sql
    assert 'applications.role_id' in sql
    assert 'join roles' in sql
    assert 'roles.title' in sql
    assert 'candidates.job_titles ilike' in sql


def test_review_status_filter_is_applied_when_requested():
    statement = candidate_search_query(None, None, None, None, limit=None, review_required=True)
    sql = str(statement.compile(dialect=postgresql.dialect())).lower()

    assert 'candidates.extraction_review_required' in sql

    clean_statement = candidate_search_query(None, None, None, None, limit=None, review_required=False)
    clean_sql = str(clean_statement.compile(dialect=postgresql.dialect())).lower()
    assert 'candidates.location is not null' in clean_sql
    assert 'candidates.job_titles is not null' in clean_sql
    assert 'candidates.phone is not null' in clean_sql


def test_location_filter_uses_a_bounded_substring_match():
    statement = candidate_search_query(None, None, None, None, limit=25, location='Bengaluru')
    sql = str(statement.compile(dialect=postgresql.dialect())).lower()

    assert 'candidates.location ilike' in sql


def test_compact_search_migration_keeps_profile_fields_and_excludes_raw_resume_body():
    source = Path(__file__).parents[1].joinpath('migrations', '025_compact_candidate_search_document.sql').read_text(encoding='utf-8')

    assert 'drop column if exists search_document' in source.lower()
    assert 'coalesce(keywords' in source
    assert 'coalesce(extracted_text' not in source
