from fastapi import HTTPException, Request
from redis.asyncio import Redis

from ..config import get_settings


async def _rate_limit(request: Request, key_prefix: str, limit: int, window_seconds: int, unavailable_detail: str, quota_detail: str) -> None:
    settings = get_settings()
    source = request.client.host if request.client else 'unknown'
    key = f'truhyre:{key_prefix}:{source}'
    redis = Redis.from_url(settings.redis_url, decode_responses=True)
    try:
        try:
            count = await redis.incr(key)
            if count == 1:
                await redis.expire(key, window_seconds)
        except Exception as exc:
            raise HTTPException(status_code=503, detail=unavailable_detail) from exc
    finally:
        await redis.aclose()
    if count > limit:
        raise HTTPException(status_code=429, detail=quota_detail, headers={'Retry-After': str(window_seconds)})


async def public_career_rate_limit(request: Request) -> None:
    """Limit public career submissions per source address using the private Redis service."""
    settings = get_settings()
    await _rate_limit(request, 'public-careers', settings.public_career_rate_limit, settings.public_career_rate_window_seconds, 'Public applications are temporarily unavailable.', 'Too many applications from this source. Please try again later.')


async def staff_login_rate_limit(request: Request) -> None:
    """Limit staff login attempts per source address and fail closed if Redis is unavailable."""
    settings = get_settings()
    await _rate_limit(request, 'staff-login', settings.staff_login_rate_limit, settings.staff_login_rate_window_seconds, 'Authentication is temporarily unavailable.', 'Too many login attempts from this source. Please try again later.')
