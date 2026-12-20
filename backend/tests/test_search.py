from sqlalchemy.dialects import postgresql

from backend.app.services.search import candidate_search_query


def test_whitespace_search_filters_are_treated_as_empty():
    statement = candidate_search_query('   ', None, '  ', None, limit=None)

    assert statement.whereclause is None


def test_keyword_search_keeps_full_text_filter_and_rank_ordering():
    statement = candidate_search_query('python engineer', None, None, None, limit=25)
    sql = str(statement.compile(dialect=postgresql.dialect()))

    assert 'search_document @@ plainto_tsquery' in sql
    assert 'ts_rank(search_document' in sql
    assert 'LIMIT' in sql
