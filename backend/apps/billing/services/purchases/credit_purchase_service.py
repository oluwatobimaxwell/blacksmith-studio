"""`CreditPurchaseService`: credits bought at a vendor, put in the wallet once however often the webhook comes."""

from __future__ import annotations

from django.db import transaction

from apps.billing.enums import CreditPurchaseStatus, CreditTransactionKind
from apps.billing.models import CreditPurchase, CreditWallet
from apps.billing.providers.base import NormalizedEvent
from apps.billing.services.credits.credit_wallet_ledger import CreditWalletLedger
from apps.billing.services.subjects.billing_subject_service import BillingSubjectService


class CreditPurchaseService:
    @transaction.atomic
    def credit_wallet_from_event(self, event: NormalizedEvent) -> CreditPurchase:
        session = event.object
        session_id = session.get('id') or ''
        metadata = session.get('metadata') or {}
        credits = int(metadata.get('credits') or 0)
        amount_total = int(session.get('amount_total') or 0)
        payment_intent_id = session.get('payment_intent') or ''

        if not session_id or credits <= 0:
            raise ValueError(
                'Credit checkout session missing id or credits metadata.',
            )

        subject = BillingSubjectService().from_ref(event.subject_ref)

        purchase, created = CreditPurchase.objects.get_or_create(
            provider=event.provider,
            provider_checkout_session_id=session_id,
            defaults={
                'organization': subject.organization,
                'credits_added': credits,
                'amount_paid_cents': amount_total,
                'provider_payment_intent_id': payment_intent_id,
                'status': CreditPurchaseStatus.SUCCEEDED,
            },
        )
        if not created:
            return purchase

        try:
            CreditWalletLedger(subject.organization).add(
                credits, kind=CreditTransactionKind.PURCHASE, reason=f'Credit pack — {credits} credits',
            )
        except CreditWallet.DoesNotExist as exc:
            # Said loudly, rather than dropping credits they paid for.
            raise ValueError(
                f'No CreditWallet for organization={subject.organization.pk}. '
                'Credit pack purchased but balance not applied — investigate.'
            ) from exc
        return purchase
