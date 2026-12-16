"""`PaystackChanges` — moving a Paystack subscription to another plan,
price or seat count.

Each is a swap (see `vendor_subscriptions.py`) dated to the next
renewal, so the new amount is charged from then. A dearer plan pays the
difference for the days left first (`ChangeCharge`), on Paystack's
checkout page (`create_plan_change_session`), and its webhook makes the
swap. Seats don't: they are added now and paid with the next
payment, their credits starting then.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from django.utils import timezone

from utils.money import CATALOG_CURRENCY, Money

from apps.billing.enums import PayWhen, PriceInterval
from apps.billing.exceptions import ExtraSeatsRefused, NoProviderSubscription
from apps.billing.providers.base import ProrationLineItem, ProrationPreview, SubscriptionChange
from apps.billing.providers.checkout_copy import CheckoutCopy
from apps.billing.providers.checkout_kind import CheckoutKind
from apps.billing.providers.checkout_metadata import CheckoutMetadata
from apps.billing.providers.paystack.billing_period import BillingPeriod
from apps.billing.providers.paystack.change_charge import ChangeCharge
from apps.billing.providers.paystack.change_quote import ChangeQuote
from apps.billing.providers.paystack.constants import CHANGE_REFERENCE_PREFIX

if TYPE_CHECKING:
    from apps.billing.models import ProviderPrice
    from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['PaystackChanges']

SEATS_PAID_LATER = "Paystack can't charge for seats today. They're added now and paid with your next payment."


class PaystackChanges:
    def preview_subscription_change(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> ProrationPreview:
        quote = self._quote(subject, plan_slug, interval, extra_seats)
        lines = [ProrationLineItem(
            description=CheckoutCopy.plan_change(plan_slug), amount_cents=quote.today_usd_cents,
        )] if quote.today_usd_cents else []
        return ProrationPreview(
            prorated_amount_cents=quote.today_usd_cents, currency=CATALOG_CURRENCY, next_invoice_date=quote.period_end,
            line_items=lines, next_amount_cents=quote.price.catalog_amount_minor,
        )

    def apply_subscription_change(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> SubscriptionChange:
        quote = self._quote(subject, plan_slug, interval, extra_seats)
        self._move(subject, quote.vendor, quote.price, quote.period_end)
        return SubscriptionChange(applied=True)

    def create_plan_change_session(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None,
        amount_usd_cents: int, success_url: str,
    ) -> str:
        """The swap is made by the payment's webhook, onto the card it used."""
        quote = self._quote(subject, plan_slug, interval, extra_seats)
        return self.hosted_payment(
            subject, amount_kobo=Money.convert_minor(amount_usd_cents, self.charge_currency), reference_prefix=CHANGE_REFERENCE_PREFIX,
            metadata=CheckoutMetadata.of(
                subject, CheckoutKind.PLAN_CHANGE, plan_slug=plan_slug, plan_code=quote.price.external_id,
                start_date=quote.period_end.isoformat(), replaces=quote.vendor['subscription_code'],
                usd_cents=amount_usd_cents, description=CheckoutCopy.plan_change(plan_slug),
            ),
            success_url=success_url, channels=['card'],
        )

    def move_to_price(self, *, subject: 'BillingSubject', price_id: str) -> None:
        from apps.billing.models import ProviderPrice

        code = subject.subscription.provider_subscription_id
        if not code:
            return
        vendor = self._vendor_subscription(code)
        price = ProviderPrice.objects.get(provider=self.slug, external_id=price_id)
        self._move(subject, vendor, price, BillingPeriod.parse(vendor.get('next_payment_date')))

    def preview_extra_seats(self, *, subject: 'BillingSubject', quantity: int) -> ProrationPreview:
        price = self._seat_price(subject, quantity)
        return ProrationPreview(
            prorated_amount_cents=0, currency=CATALOG_CURRENCY, next_invoice_date=subject.subscription.current_period_end,
            next_amount_cents=price.catalog_amount_minor,
        )

    def set_extra_seats(self, *, subject: 'BillingSubject', quantity: int, pay_when: str) -> SubscriptionChange:
        if pay_when == PayWhen.NOW:
            raise ExtraSeatsRefused(SEATS_PAID_LATER)
        price = self._seat_price(subject, quantity)
        if price.pk == subject.subscription.provider_price_id:
            return SubscriptionChange(applied=True)
        vendor = self._vendor_subscription(subject.subscription.provider_subscription_id)
        self._move(subject, vendor, price, BillingPeriod.parse(vendor.get('next_payment_date')))
        return SubscriptionChange(applied=True)

    def _move(self, subject: 'BillingSubject', vendor: dict, price: 'ProviderPrice', start: datetime | None) -> None:
        start = start or timezone.now() + BillingPeriod.delta(price.plan_price.interval)
        self._record(subject, self._swap(vendor, plan_code=price.external_id, start_date=start))

    def _seat_price(self, subject: 'BillingSubject', quantity: int) -> 'ProviderPrice':
        from apps.billing.services.prices.seat_bundle_prices import SeatBundlePrices

        sub = subject.subscription
        if not sub.provider_subscription_id:
            raise NoProviderSubscription()
        return SeatBundlePrices().price_for(
            plan_slug=sub.plan_slug, interval=sub.billing_interval or PriceInterval.MONTH, provider=self.slug,
            extra_seats=quantity,
        )

    def _quote(self, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None) -> ChangeQuote:
        from apps.billing.services.prices.seat_bundle_prices import SeatBundlePrices

        sub = subject.subscription
        if not sub.provider_subscription_id:
            raise NoProviderSubscription()
        vendor = self._vendor_subscription(sub.provider_subscription_id)
        price = SeatBundlePrices().price_for(
            plan_slug=plan_slug, interval=interval, provider=self.slug,
            extra_seats=sub.extra_seats if extra_seats is None else extra_seats,
        )
        period_end = BillingPeriod.parse(vendor.get('next_payment_date')) or sub.current_period_end
        old_cents, old_interval = self._paying_now(sub, vendor)
        today = ChangeCharge.usd_cents(
            old_cents=old_cents, old_interval=old_interval,
            new_cents=price.catalog_amount_minor, new_interval=price.plan_price.interval,
            period_end=period_end, now=timezone.now(),
        )
        return ChangeQuote(vendor=vendor, price=price, today_usd_cents=today, period_end=period_end)

    def _paying_now(self, sub, vendor: dict) -> tuple[int, str]:
        """What the subscription costs a period now, in catalog cents."""
        if sub.provider_price_id:
            return sub.provider_price.catalog_amount_minor, sub.provider_price.plan_price.interval
        plan = vendor.get('plan') or {}
        return self._catalog_cents(int(vendor.get('amount') or 0)), plan.get('interval') or ''
