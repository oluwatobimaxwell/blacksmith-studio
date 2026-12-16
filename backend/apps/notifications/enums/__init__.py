"""Public enums for `apps.notifications`.

Two stable wire-format enums everything else keys off:
  - `NotificationEvent` — one member per event kind the system can
    emit. The value is the string written to receipt rows + handler
    registry keys.
  - `NotificationCategory` — preference categories. 5 toggleable in
    settings (sprints / meetings / channels & dms / reviews & growth
    / docs); 3 non-toggleable for auth/billing/academy events that
    must ship regardless of preference.
"""

from .attention import ATTENTION_EVENT_KINDS
from .categories import (
    NON_TOGGLEABLE_CATEGORIES,
    TOGGLEABLE_CATEGORIES,
    NotificationCategory,
)
from .events import NotificationEvent

__all__ = [
    'ATTENTION_EVENT_KINDS',
    'NON_TOGGLEABLE_CATEGORIES',
    'TOGGLEABLE_CATEGORIES',
    'NotificationCategory',
    'NotificationEvent',
]
