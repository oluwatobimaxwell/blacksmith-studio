"""`LinkSearch` — what a link in a chat points at, as a card: its site, title, description and picture."""

from __future__ import annotations

import hashlib

from django.core.cache import cache

from apps.search.services.link_search.page_meta import PageMeta
from apps.search.services.link_search.page_reader import PageReader

__all__ = ['LinkSearch']

_FOUND_SECONDS = 24 * 60 * 60
#: A page that gave nothing is asked again sooner: it may have been down.
_MISSED_SECONDS = 60 * 60
_MISSED = 'missed'


class LinkSearch:
    """Read once per address a day, so a chat full of the same link costs one call to its site."""

    def of(self, url: str) -> dict[str, str] | None:
        key = f'link-preview:{hashlib.sha256(url.encode()).hexdigest()}'
        cached = cache.get(key)
        if cached is not None:
            return None if cached == _MISSED else cached
        preview = self._read(url)
        cache.set(key, preview or _MISSED, _FOUND_SECONDS if preview else _MISSED_SECONDS)
        return preview

    @staticmethod
    def _read(url: str) -> dict[str, str] | None:
        page = PageReader().html(url)
        if page is None:
            return None
        html, final_url = page
        fields = PageMeta.of(html, final_url)
        return {'url': url, **fields} if fields['title'] else None
