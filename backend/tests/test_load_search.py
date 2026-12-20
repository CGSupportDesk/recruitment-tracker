import pytest

from backend.scripts.load_search import validate_benchmark_target


@pytest.mark.parametrize('url', ['http://localhost:8000', 'https://staging-api.example.invalid'])
def test_load_search_allows_local_and_staging_targets(url):
    assert validate_benchmark_target(url) == url


def test_load_search_rejects_production_like_target_without_override():
    with pytest.raises(ValueError, match='non-staging'):
        validate_benchmark_target('https://api.theclosinggap.net')


def test_load_search_requires_explicit_override_for_nonstaging_target():
    assert validate_benchmark_target('https://api.theclosinggap.net', allow_nonstaging=True) == 'https://api.theclosinggap.net'
