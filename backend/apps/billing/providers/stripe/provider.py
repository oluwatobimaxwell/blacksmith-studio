"""`StripePaymentProvider` — plans, seats and top-ups, charged in dollars.

The `stripe` package is the ONLY code allowed to `import stripe`. What the
provider does lives in the mixins beside this file: webhooks, checkout,
changes, the subscription's items, and prices.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

import stripe
from django.conf import settings

from apps.billing.enums import PaymentProvider as PaymentProviderEnum
from apps.billing.exceptions import NoProviderSubscription
from apps.billing.plans import TOPUP, topup_credits_for_usd_cents
from apps.billing.providers.capabilities import (
    CreditCheckout,
    PaymentProvider,
    PriceSync,
    SeatBilling,
    SubscriptionBilling,
)
from apps.billing.providers.checkout_metadata import CheckoutMetadata
from apps.billing.providers.stripe.changes import StripeChanges
from apps.billing.providers.stripe.checkout import StripeCheckout
from apps.billing.providers.stripe.prices import StripePrices
from apps.billing.providers.stripe.subscription_items import StripeSubscriptionItems
from apps.billing.providers.stripe.webhooks import StripeWebhooks

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['StripePaymentProvider']

# The smallest top-up Stripe will take. Not Stripe's own limit ($0.50) but
# what a card fee on a small international charge leaves worth collecting,
# and the same $5 the pricing page promises. A naira buyer is not held to it.
MIN_CREDITS = topup_credits_for_usd_cents(TOPUP.min_purchase_usd_cents)


class StripePaymentProvider(
    StripeWebhooks, StripeCheckout, StripeChanges, StripeSubscriptionItems, StripePrices,
    PaymentProvider, CreditCheckout, SubscriptionBilling, SeatBilling, PriceSync,
):
    slug = PaymentProviderEnum.STRIPE.value
    name = PaymentProviderEnum.STRIPE.label
    blurb = 'International cards, charged in dollars.'
    charge_currency = 'USD'
    min_credits = MIN_CREDITS

    def __init__(self) -> None:
        stripe.api_key = settings.STRIPE_API_KEY

    @classmethod
    def is_configured(cls) -> bool:
        return bool(settings.STRIPE_API_KEY)

    # ── customer ───────────────────────────────────────────────────────

    def ensure_customer(self, subject: 'BillingSubject') -> str:
        sub = subject.subscription
        if sub.provider == self.slug and sub.provider_customer_id:
            return sub.provider_customer_id
        customer = stripe.Customer.create(
            email=subject.organization.billing_email,
            name=self._name_for(subject),
            metadata=CheckoutMetadata.of(subject),
        )
        return customer['id']

    def update_customer_email(self, customer_id: str, email: str) -> None:
        stripe.Customer.modify(customer_id, email=email)

    def create_portal_session(self, *, subject: 'BillingSubject', return_url: str) -> str:
        session = stripe.billing_portal.Session.create(customer=self.ensure_customer(subject), return_url=return_url)
        return session['url']

    # ── subscription ───────────────────────────────────────────────────

    def cancel_subscription(self, *, subject: 'BillingSubject', at_period_end: bool) -> None:
        sub_id = subject.subscription.provider_subscription_id
        if not sub_id:
            return
        if at_period_end:
            stripe.Subscription.modify(sub_id, cancel_at_period_end=True)
        else:
            stripe.Subscription.cancel(sub_id)

    def retrieve_subscription(self, subscription_id: str) -> dict:
        sub = stripe.Subscription.retrieve(subscription_id)
        return sub.to_dict() if hasattr(sub, 'to_dict') else dict(sub)

    def _vendor_subscription(self, subject: 'BillingSubject') -> dict:
        sub_id = subject.subscription.provider_subscription_id
        if not sub_id:
            raise NoProviderSubscription()
        return stripe.Subscription.retrieve(sub_id)

    @staticmethod
    def _name_for(subject: 'BillingSubject') -> str:
        """A solo workspace reads better in Stripe's dashboard under its
        owner's name; a shared one under its own."""
        from apps.organizations.enums import ManagerStatus
        from apps.organizations.models import OrganizationManager

        org = subject.organization
        if org.created_by is None:
            return org.name
        is_solo = not OrganizationManager.objects.filter(
            organization=org, status=ManagerStatus.ACTIVE,
        ).exclude(user_id=org.created_by_id).exists()
        if is_solo:
            full = f'{org.created_by.first_name or ""} {org.created_by.last_name or ""}'.strip()
            return full or org.billing_email or org.name
        return org.name
