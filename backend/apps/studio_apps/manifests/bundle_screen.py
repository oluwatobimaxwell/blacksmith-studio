"""`BundleScreen`: checking that a manifest names one of its bundle's screens: a route of its one entry, or an HTML
file under `ui/`."""

from __future__ import annotations

import re
from collections.abc import Collection
from typing import Any, ClassVar

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.app_place import AppPlace

__all__ = ['BundleScreen']


class BundleScreen:
    #: A route a place starts on: a path, with no part left for the app to fill in.
    ROUTE: ClassVar[re.Pattern[str]] = re.compile(r'^/[A-Za-z0-9._~/-]{0,199}$')

    @classmethod
    def check_place(cls, place: Any, files: Collection[str], *, named: str) -> None:
        """A tab or card: its `route` in the app's one entry, or its own `ui` page. `named` is where the manifest
        names it, as the developer reads it: `"adds.tab"`."""
        if not isinstance(place, dict):
            raise AppRefused(f'{named} must say where it opens: a "route", such as "/".')
        if 'route' not in place:
            cls.check(place.get('ui'), files, named=f'{named}\'s "ui"')
            return
        route = place['route']
        if not isinstance(route, str) or not cls.ROUTE.match(route):
            raise AppRefused(f'{named}\'s "route" must be a path, such as "/" or "/cards/milestone".')
        if AppPlace.ENTRY not in files:
            raise AppRefused(f'The bundle has no {AppPlace.ENTRY}, which {named}\'s "route" opens.')

    @staticmethod
    def check(ui: Any, files: Collection[str], *, named: str) -> None:
        """`named` is where the manifest names it, as the developer reads it: `"adds.tab.ui"`."""
        if not isinstance(ui, str) or not ui.startswith('ui/') or not ui.endswith('.html'):
            raise AppRefused(f'{named} must name an HTML file under "ui/", such as "ui/index.html".')
        if ui not in files:
            raise AppRefused(f'The bundle has no {ui}, which {named} names.')
