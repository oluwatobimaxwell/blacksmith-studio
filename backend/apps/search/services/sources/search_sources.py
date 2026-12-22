from __future__ import annotations

from apps.search.services.sources.base import SearchSource

__all__ = ['SearchSources']


class SearchSources:
    """Every searchable kind, in families the client groups and filters by. A product adds its own when it starts."""

    #: The order results are grouped in.
    _FAMILIES = ('chats', 'work', 'knowledge', 'conversation', 'people', 'learning', 'places')
    _by_family: dict[str, list[SearchSource]] = {family: [] for family in _FAMILIES}

    @classmethod
    def register(cls, family: str, *sources: SearchSource) -> None:
        cls._by_family[family].extend(sources)

    @classmethod
    def all(cls) -> list[SearchSource]:
        return [source for sources in cls._by_family.values() for source in sources]

    @classmethod
    def family_of(cls, kind: str) -> str | None:
        return next((family for family, sources in cls._by_family.items() if kind in {s.kind for s in sources}), None)
