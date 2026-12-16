"""`redis_client` — the Redis the app keeps short-lived lines in, from the URL the channels layer already needs."""

from __future__ import annotations

from functools import lru_cache

from django.conf import settings
from redis import Redis

__all__ = ['redis_client']


@lru_cache(maxsize=1)
def redis_client() -> Redis:
    """One client, built on first use, its pool shared. A URL that is not a Redis one raises when used, not here, so
    each caller treats it as Redis being down."""
    return Redis.from_url(getattr(settings, 'PR_REVIEW_REDIS_URL', None) or settings.CELERY_BROKER_URL, decode_responses=True)
