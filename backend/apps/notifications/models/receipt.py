"""`NotificationReceipt` — outbox + in-app inbox in one model.

Every emitted notification writes one row, synchronously, inside the
triggering domain transaction. The Celery worker reads pending rows
(no `email_dispatched_at`) and fans out to the user's enabled
channels. The same row drives the in-app bell dropdown — `title` and
`body` are pre-rendered at dispatch so the inbox display doesn't
depend on the handler class still existing at view time.

Dedupe is structural: `unique_together = (user, event_kind,
subject_id)`. For one-shot events (`SPRINT_STARTED`) the subject is
the sprint id; for digests the subject is a date string
(`2026-06-20`) so each day's digest is its own row.
"""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.notifications.enums import NotificationEvent


class NotificationReceipt(BaseModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    event_kind = models.CharField(
        max_length=64,
        choices=[(e.value, e.value) for e in NotificationEvent],
    )
    # Stable identifier of the thing the notification is about — the
    # sprint id for SPRINT_STARTED, the doc id for DOC_PUBLISHED, a
    # date string for digests. Combined with (user, event_kind) it
    # forms the natural dedupe key.
    # Up to 200 chars so composite keys (`<conv>:<user>:<bucket>`,
    # `<sprint>:<call>`, etc.) fit without hashing. Two UUIDs alone
    # are 73 chars; the old 64-char cap silently overflowed.
    subject_id = models.CharField(max_length=200, blank=True, default='')
    # Raw context the handler captured at dispatch. Pre-rendering
    # `title`/`body` from this means the inbox renders even if the
    # handler class is renamed or deleted later, but we keep the raw
    # data here for debugging / re-render-on-demand if a template
    # ever changes.
    context = models.JSONField(default=dict, blank=True)

    # Pre-rendered display strings — the in-app inbox reads these
    # directly. Email re-renders from the template at delivery time
    # so we don't ship plain-text-rendered HTML through Brevo.
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True, default='')
    action_url = models.CharField(max_length=500, blank=True, default='')

    # In-app inbox read state.
    read_at = models.DateTimeField(null=True, blank=True)

    # Email delivery state — populated by the Celery worker.
    email_dispatched_at = models.DateTimeField(null=True, blank=True)
    email_failed_at = models.DateTimeField(null=True, blank=True)
    email_error = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'event_kind', 'subject_id'],
                name='unique_notification_per_subject',
            ),
        ]
        indexes = [
            # Inbox feed.
            models.Index(fields=['user', '-created_at']),
            # Pending delivery scan — used if we ever sweep stuck rows.
            models.Index(
                fields=['email_dispatched_at'],
                name='notif_pending_email_idx',
                condition=models.Q(email_dispatched_at__isnull=True),
            ),
        ]

    def __str__(self) -> str:
        return f'{self.event_kind} → {self.user_id} ({self.id})'
