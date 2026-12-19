from fastapi import HTTPException, Request
from redis.asyncio import Redis

from ..config import get_settings


async def public_career_rate_limit(request: Request) -> None:
    """Limit public career submissions per source address using the private Redis service."""
    settings = get_settings()
    source = request.client.host if request.client else 'unknown'
    key = f'truhyre:public-careers:{source}'
    redis = Redis.from_url(settings.redis_url, decode_responses=True)
    try:
        try:
            count = await redis.incr(key)
            if count == 1:
                await redis.expire(key, settings.public_career_rate_window_seconds)
        except Exception as exc:
            raise HTTPException(status_code=503, detail='Public applications are temporarily unavailable.') from exc
    finally:
        await redis.aclose()
    if count > settings.public_career_rate_limit:
        raise HTTPException(status_code=429, detail='Too many applications from this source. Please try again later.')
