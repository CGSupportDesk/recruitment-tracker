import asyncio
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from backend.app.services import rate_limit


class FakeRedis:
    def __init__(self, count: int = 0, error: Exception | None = None, ttl: int = -1):
        self.count = count
        self.error = error
        self.ttl_value = ttl
        self.expiry: int | None = None
        self.closed = False
        self.deleted_key: str | None = None
        self.last_key: str | None = None

    async def incr(self, key: str) -> int:
        self.last_key = key
        if self.error:
            raise self.error
        self.count += 1
        return self.count

    async def ping(self) -> bool:
        if self.error:
            raise self.error
        return True

    async def expire(self, _key: str, seconds: int) -> bool:
        self.expiry = seconds
        return True

    async def ttl(self, _key: str) -> int:
        if self.error:
            raise self.error
        assert not self.closed, 'TTL must be read before Redis is closed'
        return self.ttl_value

    async def delete(self, key: str) -> int:
        if self.error:
            raise self.error
        self.deleted_key = key
        return 1

    async def aclose(self) -> None:
        self.closed = True


class FakeRequest:
    client = SimpleNamespace(host='203.0.113.10')
    method = 'POST'

    def __init__(self, method: str = 'POST', host: str = '203.0.113.10'):
        self.method = method
        self.client = SimpleNamespace(host=host)


def test_public_career_rate_limit_allows_request_and_sets_window(monkeypatch):
    redis = FakeRedis()
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', public_career_rate_limit=2, public_career_rate_window_seconds=300),
    )

    asyncio.run(rate_limit.public_career_rate_limit(FakeRequest()))

    assert redis.count == 1
    assert redis.expiry == 300
    assert redis.closed is True


def test_public_career_rate_limit_rejects_after_quota(monkeypatch):
    redis = FakeRedis(count=2, ttl=87)
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', public_career_rate_limit=2, public_career_rate_window_seconds=300),
    )

    try:
        asyncio.run(rate_limit.public_career_rate_limit(FakeRequest()))
    except HTTPException as error:
        assert error.status_code == 429
        assert error.headers == {'Retry-After': '87'}
        assert error.detail.endswith('Retry again in 87 seconds.')
    else:
        raise AssertionError('Expected the public career quota to be enforced')

    assert redis.closed is True


def test_public_career_rate_limit_fails_closed_when_redis_is_unavailable(monkeypatch):
    redis = FakeRedis(error=ConnectionError('redis unavailable'))
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', public_career_rate_limit=2, public_career_rate_window_seconds=300),
    )

    try:
        asyncio.run(rate_limit.public_career_rate_limit(FakeRequest()))
    except HTTPException as error:
        assert error.status_code == 503
    else:
        raise AssertionError('Expected public career intake to fail closed')

    assert redis.closed is True


def test_public_career_listing_uses_a_separate_read_budget(monkeypatch):
    redis = FakeRedis(count=2)
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', public_career_rate_limit=2, public_career_rate_window_seconds=300),
    )

    asyncio.run(rate_limit.public_career_rate_limit(FakeRequest('GET')))

    assert redis.count == 3
    assert redis.last_key == 'truhyre:public-careers-read:203.0.113.10'
    assert redis.closed is True


def test_staff_login_rate_limit_only_checks_redis_availability(monkeypatch):
    redis = FakeRedis()
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', staff_login_rate_limit=3, staff_login_rate_window_seconds=120),
    )

    asyncio.run(rate_limit.staff_login_rate_limit(FakeRequest()))

    assert redis.count == 0
    assert redis.expiry is None
    assert redis.closed is True


def test_internal_chat_rate_limit_allows_burst_budget_and_sets_window(monkeypatch):
    redis = FakeRedis()
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', internal_chat_rate_limit=120, internal_chat_rate_window_seconds=60),
    )

    asyncio.run(rate_limit.internal_chat_rate_limit(FakeRequest()))

    assert redis.count == 1
    assert redis.expiry == 60
    assert redis.last_key == 'truhyre:internal-chat:203.0.113.10'
    assert redis.closed is True


def test_internal_chat_rate_limit_rejects_floods_and_fails_closed(monkeypatch):
    redis = FakeRedis(count=120, ttl=23)
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', internal_chat_rate_limit=120, internal_chat_rate_window_seconds=60),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(rate_limit.internal_chat_rate_limit(FakeRequest()))

    assert error.value.status_code == 429
    assert error.value.headers == {'Retry-After': '23'}
    assert redis.closed is True


def test_internal_chat_rate_limit_fails_closed_when_redis_is_unavailable(monkeypatch):
    redis = FakeRedis(error=ConnectionError('redis unavailable'))
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', internal_chat_rate_limit=120, internal_chat_rate_window_seconds=60),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(rate_limit.internal_chat_rate_limit(FakeRequest()))

    assert error.value.status_code == 503
    assert redis.closed is True


def test_failed_staff_login_rate_limit_is_scoped_to_username(monkeypatch):
    redis = FakeRedis(count=3, ttl=41)
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', staff_login_rate_limit=3, staff_login_rate_window_seconds=120),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(rate_limit.record_staff_login_failure(FakeRequest(), 'Admin'))

    assert error.value.status_code == 429
    assert error.value.detail.endswith('Retry again in 41 seconds.')
    assert error.value.headers == {'Retry-After': '41'}
    assert redis.closed is True


def test_failed_staff_login_quota_isolated_between_sources(monkeypatch):
    redis = FakeRedis()
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', staff_login_rate_limit=3, staff_login_rate_window_seconds=120),
    )

    asyncio.run(rate_limit.record_staff_login_failure(FakeRequest(host='203.0.113.10'), 'admin'))
    first_key = redis.last_key
    asyncio.run(rate_limit.record_staff_login_failure(FakeRequest(host='203.0.113.11'), 'admin'))

    assert first_key == 'truhyre:staff-login-failure:admin:203.0.113.10'
    assert redis.last_key == 'truhyre:staff-login-failure:admin:203.0.113.11'
    assert redis.count == 2


def test_staff_login_rate_limit_fails_closed_when_redis_is_unavailable(monkeypatch):
    redis = FakeRedis(error=ConnectionError('redis unavailable'))
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', staff_login_rate_limit=3, staff_login_rate_window_seconds=120),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(rate_limit.staff_login_rate_limit(FakeRequest()))

    assert error.value.status_code == 503
    assert redis.closed is True


def test_successful_staff_login_clears_only_that_username_and_source(monkeypatch):
    redis = FakeRedis()
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', staff_login_rate_limit=3, staff_login_rate_window_seconds=120),
    )

    asyncio.run(rate_limit.clear_staff_login_failures(FakeRequest(), ' Admin '))

    assert redis.deleted_key == 'truhyre:staff-login-failure:admin:203.0.113.10'
    assert redis.closed is True


def test_login_failure_cleanup_does_not_block_success_when_redis_delete_fails(monkeypatch):
    redis = FakeRedis(error=ConnectionError('redis unavailable'))
    monkeypatch.setattr(rate_limit.Redis, 'from_url', lambda *_args, **_kwargs: redis)
    monkeypatch.setattr(
        rate_limit,
        'get_settings',
        lambda: SimpleNamespace(redis_url='redis://test', staff_login_rate_limit=3, staff_login_rate_window_seconds=120),
    )

    asyncio.run(rate_limit.clear_staff_login_failures(FakeRequest(), 'admin'))

    assert redis.closed is True
