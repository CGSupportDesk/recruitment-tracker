from __future__ import annotations

from importlib.metadata import version
from pathlib import Path

from packaging.version import Version


def _requirement(name: str) -> str:
    requirements = Path(__file__).parents[1].joinpath('requirements.txt').read_text(encoding='utf-8').splitlines()
    return next(line for line in requirements if line.startswith(name))


def test_celery_redis_contract_matches_runtime_and_avoids_conflicting_extra():
    celery_requirement = _requirement('celery')
    redis_requirement = _requirement('redis')

    assert celery_requirement == 'celery==5.7.0'
    assert redis_requirement == 'redis==6.4.0'
    assert version('celery') == '5.7.0'
    assert version('redis') == '6.4.0'
    assert Version(version('kombu')) >= Version('5.7.0')
