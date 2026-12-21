"""`AppPlace`: where in an app one of the places it adds to Studio opens, its tab or a composer card."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, ClassVar

__all__ = ['AppPlace']


@dataclass(frozen=True)
class AppPlace:
    """A route of the app's one entry, or, for an app made before pages and a plain app, a page of its own."""

    #: The page under `ui/` the place loads.
    ui: str
    #: The route it starts on, in the page; '' for a page of its own.
    route: str = ''

    #: The page every route of an app with pages is served from.
    ENTRY: ClassVar[str] = 'ui/index.html'

    @classmethod
    def of(cls, raw: dict[str, Any]) -> AppPlace:
        """A place `BundleScreen` has already checked."""
        if 'route' in raw:
            return cls(ui=cls.ENTRY, route=raw['route'])
        return cls(ui=raw['ui'])
