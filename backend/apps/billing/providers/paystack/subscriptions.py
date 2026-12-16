"""`PaystackSubscriptions` — checkout and the life of a subscription.

The first payment is an ordinary hosted transaction for exactly what was
quoted: the plan with its seats, and any trials bought with it. Its
webhook starts the subscription on the card it saved, first charged a
period later. Starting it ourselves, rather than handing Paystack a plan
code at checkout, is what lets one payment cover trials beside the plan,
and ties the subscription to the workspace through our own metadata
rather than through an email two workspaces may share.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING
from uuid import uuid4

from django.utils import timezone

from utils.money import Money

from apps.billing.exceptions import NoProviderSubscription
from apps.billing.providers.checkout_copy import CheckoutCopy
from apps.billing.providers.checkout_kind import CheckoutKind
from apps.billing.providers.checkout_metadata import CheckoutMetadata
from apps.billing.providers.paystack.billing_period import BillingPeriod
from apps.billing.providers.paystack.constants import CURRENCY, SUBSCRIPTION_REFERENCE_PREFIX, TRIALS_REFERENCE_PREFIX
from apps.billing.providers.paystack.pending_return import pending_return_url

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

logger = logging.getLogger(__name__)

__all__ = ['PaystackSubscriptions']


class PaystackSubscriptions:
    def create_subscription_session(
        self,
        *,
        subject: 'BillingSubject',
        plan_slug: str,
        interval: str,
        success_url: str,
        cancel_url: str,
        trial_days: int = 0,
        extra_seats: int = 0,
        extra_trials: int = 0,
        extra_trials_usd_cents: int = 0,
    ) -> str:
        """`cancel_url` can't be honoured: Paystack returns every attempt
        to one URL. A trial can't be given either; checkout asks for none."""
        from apps.billing.services.prices.seat_bundle_prices import SeatBundlePrices

        price = SeatBundlePrices().price_for(
            plan_slug=plan_slug, interval=interval, provider=self.slug, extra_seats=extra_seats,
        )
        return self.hosted_payment(
            subject,
            amount_kobo=price.amount_minor + Money.convert_minor(extra_trials_usd_cents, self.charge_currency),
            reference_prefix=SUBSCRIPTION_REFERENCE_PREFIX,
            metadata=CheckoutMetadata.of(
                subject, CheckoutKind.SUBSCRIPTION, plan_slug=plan_slug, plan_code=price.external_id,
                extra_trials=extra_trials, usd_cents=price.catalog_amount_minor + extra_trials_usd_cents,
                description=CheckoutCopy.first_payment(plan_slug),
            ),
            success_url=success_url,
            # Paid again by the subscription, so it has to be a card.
            channels=['card'],
        )

    def create_extra_trials_session(
        self,
        *,
        subject: 'BillingSubject',
        quantity: int,
        total_usd_cents: int,
        success_url: str,
        cancel_url: str,
    ) -> str:
        return self.hosted_payment(
            subject,
            amount_kobo=Money.convert_minor(total_usd_cents, self.charge_currency),
            reference_prefix=TRIALS_REFERENCE_PREFIX,
            metadata=CheckoutMetadata.of(subject, CheckoutKind.EXTRA_TRIALS, quantity=quantity, usd_cents=total_usd_cents),
            success_url=success_url,
        )

    def hosted_payment(
        self, subject: 'BillingSubject', *, amount_kobo: int, reference_prefix: str, metadata: dict[str, str],
        success_url: str, channels: list[str] | None = None,
    ) -> str:
        """A Paystack checkout page for `amount_kobo`. The webhook reads
        `metadata` (`CheckoutMetadata`) back to know what was paid for, and
        for whom."""
        body = {
            'email': subject.organization.billing_email,
            # Kobo: the minor unit, and the opposite of Flutterwave.
            'amount': amount_kobo,
            'currency': CURRENCY,
            'reference': f'{reference_prefix}{uuid4().hex}',
            'callback_url': pending_return_url(success_url),
            'metadata': metadata,
        }
        if channels:
            body['channels'] = channels
        url = (self.post('/transaction/initialize', body).get('data') or {}).get('authorization_url')
        if not url:
            raise self.ERROR('Paystack initialize returned no authorization_url')
        return url

    def subscription_from_checkout(self, session: dict) -> dict | None:
        """Start the subscription a first payment paid for, or, for a plan
        change paid on a checkout page, swap to it."""
        from apps.billing.models import ProviderPrice

        meta = session.get('metadata') or {}
        price = ProviderPrice.objects.select_related('plan_price').get(provider=self.slug, external_id=meta['plan_code'])
        authorization = session.get('authorization_code') or ''
        if not authorization:
            raise self.ERROR(f'Payment {session.get("id")} left no reusable card to subscribe with.')
        if meta.get('kind') == CheckoutKind.PLAN_CHANGE:
            return self._swap(
                self._vendor_subscription(meta['replaces']), plan_code=price.external_id,
                start_date=BillingPeriod.parse(meta['start_date']),
                customer_code=session.get('customer') or '', authorization=authorization,
            )
        code = self._start(
            org_id=meta.get('org_id') or '', customer_id=session.get('customer_id'),
            customer_code=session.get('customer') or '', plan_code=price.external_id, authorization=authorization,
            start_date=timezone.now() + BillingPeriod.delta(price.plan_price.interval),
        )
        return self.retrieve_subscription(code)

    def cancel_subscription(self, *, subject: 'BillingSubject', at_period_end: bool) -> None:
        """Paystack only stops renewal, so the time paid for is kept either
        way, and the subscription ends when it runs out."""
        code = subject.subscription.provider_subscription_id
        if not code:
            return
        self._disable(self._vendor_subscription(code))
        from apps.billing.services.subscriptions.subscription_sync_service import SubscriptionSyncService

        SubscriptionSyncService().refresh(subject.subscription)

    def update_customer_email(self, customer_id: str, email: str) -> None:
        """Paystack keys a customer on their email and won't change it. The
        next checkout uses the new one; a running subscription keeps the old."""
        logger.info('paystack: customer %s keeps their email; new checkouts use %s', customer_id, email)

    def create_portal_session(self, *, subject: 'BillingSubject', return_url: str) -> str:
        """Paystack's own page for the card and cancelling. It has no return
        link, so the app opens it in a new tab."""
        code = subject.subscription.provider_subscription_id
        if not code:
            raise NoProviderSubscription()
        link = (self.get(f'/subscription/{code}/manage/link').get('data') or {}).get('link')
        if not link:
            raise self.ERROR('Paystack returned no manage link')
        return link
