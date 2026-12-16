"""`Presence` — whether a person has the app in front of them now. A visible tab they have used lately says `here` over
its socket every minute; each `here` keeps a mark in the cache for `TTL`, so the mark lapses on its own once every such
tab is hidden, idle, closed or asleep. An open socket alone says nothing: a tab left in the background keeps one."""

from __future__ import annotations

from django.core.cache import cache

__all__ = ['Presence']


class Presence:
    #: A little over two beats, so one late beat does not read as gone.
    TTL = 150

    @staticmethod
    def _key(user_id: int) -> str:
        return f'presence:here:{user_id}'

    @classmethod
    async def ahere(cls, user_id: int) -> None:
        await cache.aset(cls._key(user_id), True, cls.TTL)

    @classmethod
    def is_here(cls, user_id: int) -> bool:
        return bool(cache.get(cls._key(user_id)))
