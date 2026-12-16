"""`PaymentProviderWebhookView` — single ingestion endpoint per
provider, keyed by URL.

Pattern matches the GitHub webhook (`/api/webhooks/github`): no auth,
CSRF-exempt, signature verified by the provider, idempotency through
the `PaymentProviderEvent` ledger keyed on (provider,
external_event_id).

Failures leave the ledger row in `status='failed'` so a future
`replay_failed_provider_events` management command can re-dispatch.
The webhook always returns 200 (other than signature failure → 400 /
unknown provider → 404) so the provider doesn't retry on dispatcher
errors that we'll handle out-of-band.
"""

from __future__ import annotations

import logging

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import status as http_status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.enums import PaymentProviderEventStatus
from apps.billing.models import PaymentProviderEvent
from apps.billing.permissions import SellsSomething
from apps.billing.providers import UnknownProvider, get_provider
from apps.billing.providers.base import SignatureError
from apps.billing.services import WebhookDispatcher

logger = logging.getLogger(__name__)


class PaymentProviderWebhookView(APIView):
    authentication_classes: list = []
    permission_classes = [SellsSomething]

    @extend_schema(request=None, responses={200: None})
    def post(self, request, provider: str):
        try:
            payment_provider = get_provider(provider)
        except UnknownProvider:
            return Response(status=http_status.HTTP_404_NOT_FOUND)

        try:
            raw_event = payment_provider.verify_webhook(
                payload=request.body, headers=request.headers,
            )
        except SignatureError as exc:
            logger.warning('%s webhook signature failed: %s', provider, exc)
            return Response(status=http_status.HTTP_400_BAD_REQUEST)

        # The provider names its own idempotency key — payload shapes
        # differ enough that the view can't read one out itself.
        ref = payment_provider.event_ref(raw_event)
        ledger, created = PaymentProviderEvent.objects.get_or_create(
            provider=provider,
            external_event_id=ref.id,
            defaults={
                'event_type': ref.type,
                'payload': raw_event,
                'status': PaymentProviderEventStatus.RECEIVED,
            },
        )
        if not created and ledger.processed_at is not None:
            return Response(status=http_status.HTTP_200_OK)

        try:
            normalized = payment_provider.parse_event(raw_event)
            WebhookDispatcher().dispatch(normalized)
            ledger.status = PaymentProviderEventStatus.PROCESSED
            ledger.processed_at = timezone.now()
        except Exception as exc:  # noqa: BLE001 — dispatcher errors get persisted
            ledger.status = PaymentProviderEventStatus.FAILED
            logger.exception('%s webhook dispatch failed: %s', provider, exc)
        finally:
            ledger.save(update_fields=['status', 'processed_at', 'updated_at'])

        return Response(status=http_status.HTTP_200_OK)
