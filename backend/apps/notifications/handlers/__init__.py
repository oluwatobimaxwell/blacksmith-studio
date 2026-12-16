"""Notification handler registry.

Each `NotificationEvent` has a `BaseNotification` subclass that knows
how to render its payload. The registry is populated by importing the
handler modules at app-ready (see `apps.py`); the dispatcher looks
up the right class by event kind.
"""

from .base import BaseNotification
from .registry import (
    UnregisteredNotificationError,
    get_handler_class,
    register_handler,
)

__all__ = [
    'BaseNotification',
    'UnregisteredNotificationError',
    'get_handler_class',
    'register_handler',
]
