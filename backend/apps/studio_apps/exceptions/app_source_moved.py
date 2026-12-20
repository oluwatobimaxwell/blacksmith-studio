"""`AppSourceMoved` — a save made over one that is no longer the app's newest: another chat saved, or someone restored,
since its folder was filled."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.studio_apps.models import AppSource

__all__ = ['AppSourceMoved']


class AppSourceMoved(Exception):
    def __init__(self, latest: AppSource) -> None:
        super().__init__(f'the newest save is now {latest.pk}')
        self.latest = latest
