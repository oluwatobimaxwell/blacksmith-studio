"""`RefundService` — handle `charge.refunded` events for credit-pack
purchases.

Scoped to wallet credits: subscription-invoice refunds are not
handled here (they'd need their own flow).

What happens to the wallet is `CreditPurchaseReversalService`'s
decision, not this one's. This finds the purchase the event is about
and hands it over; the clamp at zero, the statement line and the
idempotency all live in the one place that also serves the admin
reversing a manual sale. Before that, this path decremented the
balance with its own `F()` expression and wrote no ledger row at all,
so a refunded org's statement no longer added up to its balance.
"""

from __future__ import annotations

import logging

from django.db import transaction

from apps.billing.models import CreditPurchase
from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.purchases.credit_purchase_reversal_service import CreditPurchaseReversalService

logger = logging.getLogger(__name__)


class RefundService:
    @transaction.atomic
    def handle(self, event: NormalizedEvent) -> CreditPurchase | None:
        payload = event.object
        payment_intent_id = payload.get('payment_intent') or ''
        if not payment_intent_id:
            return None

        purchase = CreditPurchase.objects.filter(
            provider=event.provider,
            provider_payment_intent_id=payment_intent_id,
        ).first()
        if purchase is None:
            # Not a credit-pack refund — likely a subscription invoice
            # refund, which we don't handle here.
            return None

        outcome = CreditPurchaseReversalService().apply_provider_refund(
            purchase=purchase,
        )
        if outcome.credits_short:
            logger.warning(
                'Refund %s/%s: wallet was short %d of the %d credits on '
                'purchase %s — clamped at zero, investigate.',
                event.provider, payment_intent_id, outcome.credits_short,
                purchase.credits_added, purchase.pk,
            )
        return outcome.purchase
