import asyncio

from ..schemas import SearchResponse


candidate_search_cache: dict[tuple[object, ...], tuple[float, SearchResponse]] = {}
candidate_search_locks: dict[tuple[object, ...], asyncio.Lock] = {}


def invalidate_candidate_search_cache() -> None:
    """Drop cached search pages after a committed candidate-data change."""
    candidate_search_cache.clear()
