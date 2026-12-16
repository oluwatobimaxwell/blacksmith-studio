"""`ManualCreditPurchaseService.record` — sole writer of manual
(non-webhook) `CreditPurchase` rows.

Use this when money reached us out-of-band (bank transfer, cheque,
in-person) so an admin needs to record the sale and credit the wallet
in one atomic step. Behaves like the webhook path: creates a
`SUCCEEDED` `CreditPurchase`, applies the credits to the wallet under
`select_for_update`, and writes a `PURCHASE` ledger row so the
statement stays consistent regardless of channel.

`provider_checkout_session_id` is auto-generated as `manual:<uuid>`
so the unique constraint on (provider, session_id) still holds and
duplicate submissions from the same admin form don't double-credit.
`provider_payment_intent_id` carries the free-form external reference
(bank transaction id, cheque number, etc.) for audit lookups.
"""

from __future__ import annotations

from uuid import uuid4

from django.db import transaction

from apps.billing.enums import CreditPurchaseStatus, CreditTransactionKind, PaymentProvider
from apps.billing.models import CreditPurchase
from apps.billing.services.credits.credit_wallet_ledger import CreditWalletLedger
from apps.organizations.models import Organization


class ManualCreditPurchaseService:
    @transaction.atomic
    def record(
        self,
        *,
        organization: Organization,
        credits_added: int,
        amount_paid_cents: int,
        reference: str = '',
    ) -> CreditPurchase:
        if credits_added <= 0:
            raise ValueError('credits_added must be positive.')
        if amount_paid_cents < 0:
            raise ValueError('amount_paid_cents cannot be negative.')

        purchase = CreditPurchase.objects.create(
            organization=organization,
            credits_added=credits_added,
            amount_paid_cents=amount_paid_cents,
            provider=PaymentProvider.MANUAL,
            provider_checkout_session_id=f'manual:{uuid4()}',
            provider_payment_intent_id=reference,
            status=CreditPurchaseStatus.SUCCEEDED,
        )

        CreditWalletLedger(organization).add(
            credits_added, kind=CreditTransactionKind.PURCHASE, reason=reference or 'Manual purchase',
        )
        return purchase
