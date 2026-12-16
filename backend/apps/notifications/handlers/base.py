"""`BaseNotification` — one class per `NotificationEvent`.

Subclasses declare the event they handle + the preference category,
and implement two pure-function hooks:

  - `prerender(context)` — runs at dispatch, returns
    `{title, body, action_url}` for the in-app inbox. Receipt stores
    the result so the inbox never depends on the handler still
    existing.

  - `render(receipt)` — runs at delivery, returns a
    `NotificationPayload` with the email subject + rendered HTML.
    Reads `receipt.context` + any related DB rows it needs.

Splitting the work this way keeps dispatch cheap (no template
render on the request path) while still letting the email body pull
fresh data at send time.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import timedelta
from typing import Any, ClassVar

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.payloads import NotificationPayload


class BaseNotification(ABC):
    event: ClassVar[NotificationEvent]
    category: ClassVar[NotificationCategory]
    # When False, the deliver task only ships the in-app channel —
    # the email channel is skipped wholesale (so the user's category
    # preference is never even consulted). For events whose spec
    # says "in-app only" (sidebar dot territory) so the inbox grows
    # without flooding the inbox.
    email_eligible: ClassVar[bool] = True
    # When True, the email channel ignores `NotificationPreference`
    # entirely. For auth-grade events (`NEW_DEVICE_SIGN_IN`,
    # `EMAIL_VERIFY`, `PASSWORD_RESET`) the user can't mute the
    # delivery — security + access recovery override preference.
    bypass_preferences: ClassVar[bool] = False
    # When set, the email waits this long and goes only if the receipt is
    # still unread: the bell and the browser told them first, and an email
    # is for someone who was away.
    email_when_unread_after: ClassVar[timedelta | None] = None

    def __init__(self, receipt) -> None:
        self.receipt = receipt
        self.user = receipt.user
        self.context: dict[str, Any] = receipt.context or {}

    # ── dispatch-time (cheap) ─────────────────────────────────────

    @classmethod
    @abstractmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        """Return the in-app `{title, body, action_url}` for the
        receipt row. Runs synchronously inside the triggering
        transaction — keep this fast (no LLM calls, no slow joins)."""

    @classmethod
    def on_written(cls, receipt) -> None:
        """Runs once the dispatcher has written a new receipt, inside
        the same transaction. Most kinds have nothing to do."""

    # ── delivery-time (Celery) ────────────────────────────────────

    @abstractmethod
    def render(self) -> NotificationPayload:
        """Render the full per-channel payload. Runs inside the
        Celery worker — free to fetch related rows for fresher
        copy."""
