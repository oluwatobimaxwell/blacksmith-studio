"""`BundleScreen`: checking that a manifest names one of its bundle's screens, an HTML file under `ui/`."""

from __future__ import annotations

from collections.abc import Collection
from typing import Any

from apps.studio_apps.exceptions import AppRefused

__all__ = ['BundleScreen']


class BundleScreen:
    @staticmethod
    def check(ui: Any, files: Collection[str], *, named: str) -> None:
        """`named` is where the manifest names it, as the developer reads it: `"adds.tab.ui"`."""
        if not isinstance(ui, str) or not ui.startswith('ui/') or not ui.endswith('.html'):
            raise AppRefused(f'{named} must name an HTML file under "ui/", such as "ui/index.html".')
        if ui not in files:
            raise AppRefused(f'The bundle has no {ui}, which {named} names.')
