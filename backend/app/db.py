from collections.abc import AsyncGenerator
from functools import lru_cache

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from .config import get_settings

@lru_cache
def session_factory() -> async_sessionmaker[AsyncSession]:
    # Oracle Always Free's 512 MiB guest cannot safely sustain the default
    # 10+10 asyncpg connection burst. Keep a small bounded pool so concurrent
    # HR requests queue briefly instead of creating swap pressure and starving
    # PostgreSQL during cold starts.
    engine = create_async_engine(
        get_settings().database_url,
        pool_pre_ping=True,
        pool_size=4,
        max_overflow=2,
        pool_timeout=15,
    )
    return async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with session_factory()() as session:
        yield session
