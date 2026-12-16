"""`BeatHeartbeat`: a mark the scheduler leaves every minute, so a check can
tell it is running."""

from __future__ import annotations

import time

from django.core.cache import cache

#: Long enough to miss a beat or two without a false alarm.
STALE_SECONDS = 180


class BeatHeartbeat:
    CACHE_KEY = 'instance:beat-heartbeat'

    @classmethod
    def beat(cls) -> None:
        cache.set(cls.CACHE_KEY, time.time(), STALE_SECONDS * 2)

    @classmethod
    def seconds_since(cls) -> float | None:
        last = cache.get(cls.CACHE_KEY)
        return None if last is None else time.time() - last

    @classmethod
    def is_beating(cls) -> bool:
        since = cls.seconds_since()
        return since is not None and since <= STALE_SECONDS
