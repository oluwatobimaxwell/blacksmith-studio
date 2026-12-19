"""`EventsReader` — checking a manifest's `events`, the data areas whose changes its backend is sent."""

from __future__ import annotations

from typing import Any

from apps.studio_apps.events.data_event_registry import DataEventRegistry
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.manifest import Manifest

__all__ = ['EventsReader']


class EventsReader:
    """Left out by an app that wants none; what happens to the app itself is sent to every backend. Each area listed
    needs a backend to send to and a permission to read it."""

    def read(self, raw: dict[str, Any]) -> None:
        events = raw.get('events')
        if events is None:
            return
        areas = DataEventRegistry.areas()
        listed = events if isinstance(events, list) else []
        if not listed or len(set(listed)) != len(listed) or not set(listed) <= set(areas):
            raise AppRefused(
                f'The manifest\'s "events" must list, once each, areas it is sent changes of: {", ".join(areas)}.'
            )
        if not raw.get('server'):
            raise AppRefused('Events are sent to the app\'s backend: add a "server" to receive them.')
        asked = {permission.area for permission in Manifest.permissions_of(raw.get('permissions') or {})}
        for area in events:
            if area not in asked:
                raise AppRefused(f'To be sent {area} events, ask for "{area}:read" in "permissions".')
