"""`CustomerPortalService` — kick off a hosted billing portal session.

The provider (Stripe today) handles card management, invoice history,
cancellation flow, and customer email edits inside the portal UI.
This service is a thin facade so callers don't need to know about the
provider registry.
"""

from __future__ import annotations

from apps.billing.providers import SubscriptionBilling
from apps.billing.services.subjects.billing_subject import BillingSubject


class CustomerPortalService:
    def create_session(self, subject: BillingSubject, *, return_url: str) -> str:
        return SubscriptionBilling.for_subscription(subject.subscription).create_portal_session(
            subject=subject, return_url=return_url,
        )
