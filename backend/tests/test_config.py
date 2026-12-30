from backend.app.config import Settings


def test_resume_capacity_default_matches_production_requirement(monkeypatch):
    monkeypatch.delenv('MIN_RESUME_TOTAL_BYTES', raising=False)

    settings = Settings(database_url='postgresql://test', jwt_secret='x' * 32)

    assert settings.min_resume_total_bytes == 50 * 1024 * 1024 * 1024
