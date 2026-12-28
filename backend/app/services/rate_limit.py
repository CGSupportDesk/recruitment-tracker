import re

from fastapi import HTTPException, Request
from redis.asyncio import Redis

from ..config import get_settings


async def _rate_limit(request: Request, key_prefix: str, limit: int, window_seconds: int, unavailable_detail: str, quota_detail: str) -> None:
    settings = get_settings()
    source = request.client.host if request.client else 'unknown'
    key = f'truhyre:{key_prefix}:{source}'
    redis = Redis.from_url(settings.redis_url, decode_responses=True)
    retry_after = window_seconds
    try:
        try:
            count = await redis.incr(key)
            if count == 1:
                await redis.expire(key, window_seconds)
        except Exception as exc:
            raise HTTPException(status_code=503, detail=unavailable_detail) from exc
        if count > limit:
            # Redis keeps the authoritative expiry. Returning the remaining TTL
            # avoids making a legitimate user wait the full window after the
            # counter has already been partially consumed.
            try:
                ttl = await redis.ttl(key)
                if ttl > 0:
                    retry_after = ttl
            except Exception:
                # The quota has already been enforced; retain the safe
                # configured window if a best-effort TTL lookup is unavailable.
                pass
    finally:
        await redis.aclose()
    if count > limit:
        detail = quota_detail if re.search(r'retry again in \d+ seconds', quota_detail, re.IGNORECASE) else f'{quota_detail} Retry again in {retry_after} seconds.'
        raise HTTPException(status_code=429, detail=detail, headers={'Retry-After': str(retry_after)})


async def public_career_rate_limit(request: Request) -> None:
    """Limit public career submissions per source address using the private Redis service."""
    settings = get_settings()
    await _rate_limit(request, 'public-careers', settings.public_career_rate_limit, settings.public_career_rate_window_seconds, 'Public applications are temporarily unavailable.', 'Too many applications from this source. Please try again later.')


async def staff_login_rate_limit(request: Request) -> None:
    """Fail closed when Redis is unavailable without counting successful logins.

    Failed attempts are recorded after credential verification by
    ``record_staff_login_failure``. This prevents one shared office IP from
    locking out every staff member after normal successful sign-ins.
    """
    settings = get_settings()
    redis = Redis.from_url(settings.redis_url, decode_responses=True)
    try:
        try:
            await redis.ping()
        except Exception as exc:
            raise HTTPException(status_code=503, detail='Authentication is temporarily unavailable.') from exc
    finally:
        await redis.aclose()


async def record_staff_login_failure(request: Request, username: str) -> None:
    """Throttle failed credentials per source and normalized username."""
    normalized_username = username.strip().lower()[:120] or 'unknown'
    settings = get_settings()
    await _rate_limit(
        request,
        f'staff-login-failure:{normalized_username}',
        settings.staff_login_rate_limit,
        settings.staff_login_rate_window_seconds,
        'Authentication is temporarily unavailable.',
        'Too many failed login attempts for this account. Please try again later.',
    )


async def clear_staff_login_failures(request: Request, username: str) -> None:
    """Clear the failed-login window after the account authenticates successfully.

    A successful login proves the user controls the account, so retaining old
    failed attempts only creates a confusing lockout later in the same window.
    Redis cleanup is best-effort here: the login has already been authenticated
    and must not be turned into a failure because a cleanup request was lost.
    """
    normalized_username = username.strip().lower()[:120] or 'unknown'
    settings = get_settings()
    source = request.client.host if request.client else 'unknown'
    key = f'truhyre:staff-login-failure:{normalized_username}:{source}'
    redis = Redis.from_url(settings.redis_url, decode_responses=True)
    try:
        try:
            await redis.delete(key)
        except Exception:
            return
    finally:
        await redis.aclose()
