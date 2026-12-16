"""Notification handler registry — `NotificationEvent` → handler class.

Populated at import time. Each handler module calls
`register_handler(<class>)` so the dispatcher can resolve it without
a hard-coded switch.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.notifications.handlers.base import BaseNotification


_REGISTRY: dict[str, type['BaseNotification']] = {}


class UnregisteredNotificationError(LookupError):
    pass


def register_handler(handler_cls: type['BaseNotification']) -> type['BaseNotification']:
    """Decorator-friendly. Idempotent on a re-import (handy in
    autoreload-heavy dev)."""
    key = str(handler_cls.event)
    existing = _REGISTRY.get(key)
    if existing is not None and existing is not handler_cls:
        raise ValueError(
            f'Two handlers registered for {key!r}: '
            f'{existing.__name__} and {handler_cls.__name__}.',
        )
    _REGISTRY[key] = handler_cls
    return handler_cls


def get_handler_class(event_kind: str) -> type['BaseNotification']:
    try:
        return _REGISTRY[event_kind]
    except KeyError as exc:
        raise UnregisteredNotificationError(
            f'No notification handler registered for event {event_kind!r}.',
        ) from exc


def registered_events() -> list[str]:
    return sorted(_REGISTRY.keys())
