"""`PaymentProviderEvent` — provider-agnostic webhook idempotency
ledger.

NOT subject-scoped — events arrive before we know which subject they
touch; the dispatcher resolves the subject and updates subject-scoped
state. Uniqueness on `(provider, external_event_id)` guarantees a
replay produces exactly one dispatch.

Failures leave `status='failed'` so a future
`replay_failed_provider_events` management command can re-dispatch.
"""

from __future__ import annotations

from django.db import models
from django.utils import timezone

from utils.models import BaseModel

from apps.billing.enums import PaymentProvider, PaymentProviderEventStatus


class PaymentProviderEvent(BaseModel):
    provider = models.CharField(max_length=20, choices=PaymentProvider.choices)
    external_event_id = models.CharField(max_length=255)
    event_type = models.CharField(max_length=80)

    received_at = models.DateTimeField(default=timezone.now)
    processed_at = models.DateTimeField(null=True, blank=True)

    payload = models.JSONField()

    status = models.CharField(
        max_length=20,
        choices=PaymentProviderEventStatus.choices,
        default=PaymentProviderEventStatus.RECEIVED,
    )

    class Meta:
        indexes = [
            models.Index(fields=['provider', 'event_type']),
            models.Index(fields=['status']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['provider', 'external_event_id'],
                name='unique_event_per_provider',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.provider}/{self.external_event_id} [{self.status}]'
