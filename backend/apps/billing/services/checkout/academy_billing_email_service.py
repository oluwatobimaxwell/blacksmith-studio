"""`AcademyBillingEmailService.update` — update the academy's billing
email locally + sync to the active payment provider's customer record.

The provider's customer email shows on receipts / invoice headers, so
keeping it in sync matters for legibility. Local
`Organization.billing_email` is the source of truth for outbound
notifications (Phase 5 dunning emails read it).
"""

from __future__ import annotations

from django.db import transaction

from apps.billing.providers import SubscriptionBilling


class AcademyBillingEmailService:
    @transaction.atomic
    def update(self, organization, *, email: str) -> None:
        if organization.billing_email != email:
            organization.billing_email = email
            organization.save(update_fields=['billing_email', 'updated_at'])

        sub = organization.subscription
        if not sub.provider_customer_id:
            return  # No provider customer yet (a trial before checkout).
        SubscriptionBilling.for_subscription(sub).update_customer_email(
            sub.provider_customer_id, email,
        )
