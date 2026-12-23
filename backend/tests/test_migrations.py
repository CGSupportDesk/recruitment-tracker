from pathlib import Path


def test_resume_search_generated_column_uses_immutable_expression():
    sql = (Path(__file__).parents[1] / 'migrations' / '001_resume_search.sql').read_text()

    assert "'simple'::regconfig" in sql
    assert "coalesce(full_name, '') || ' ' ||" in sql
    assert 'concat_ws(' not in sql
