"""`StripeChanges` — moving a Stripe subscription to another plan, price
or seat count, and quoting it first.

A change with something to pay today is paid on a Checkout page first
(see `checkout.py`); what reaches `apply_subscription_change` owes nothing
today. More seats are paid now or with the next payment, as chosen."""

from __future__ import annotations

from dataclasses import replace
from typing import TYPE_CHECKING

import stripe

from utils.money import CATALOG_CURRENCY

from apps.billing.enums import PayWhen
from apps.billing.utils import from_timestamp
from apps.billing.providers.base import ProrationLineItem, ProrationPreview, SubscriptionChange

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['StripeChanges']


class StripeChanges:
    def preview_subscription_change(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> ProrationPreview:
        existing = self._vendor_subscription(subject)
        quote = self._quote(existing, self._items_on_plan(existing, plan_slug, interval, extra_seats))
        return quote if self._is_dearer(existing, quote, self._resets_cycle(existing, interval)) else self._nothing_today(quote)

    def apply_subscription_change(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> SubscriptionChange:
        existing = self._vendor_subscription(subject)
        items = self._items_on_plan(existing, plan_slug, interval, extra_seats)
        dearer = self._is_dearer(existing, self._quote(existing, items), self._resets_cycle(existing, interval))
        return self._apply_change(existing, items, plan_slug, increase=dearer)

    def move_to_price(self, *, subject: 'BillingSubject', price_id: str) -> None:
        sub_id = subject.subscription.provider_subscription_id
        if not sub_id:
            return
        existing = stripe.Subscription.retrieve(sub_id)
        item_id = self._plan_item(existing)['id']
        stripe.Subscription.modify(sub_id, items=[{'id': item_id, 'price': price_id}], proration_behavior='none')

    def preview_extra_seats(self, *, subject: 'BillingSubject', quantity: int) -> ProrationPreview:
        existing = self._vendor_subscription(subject)
        items = self._seat_items(existing, subject.subscription.plan_slug, quantity)
        if not items:
            return ProrationPreview(prorated_amount_cents=0, currency=CATALOG_CURRENCY, next_invoice_date=None)
        quote = self._quote(existing, items)
        return quote if quantity > self._seat_count(existing) else self._nothing_today(quote)

    def set_extra_seats(self, *, subject: 'BillingSubject', quantity: int, pay_when: str) -> SubscriptionChange:
        existing = self._vendor_subscription(subject)
        items = self._seat_items(existing, subject.subscription.plan_slug, quantity)
        if not items:
            return SubscriptionChange(applied=True)
        return self._change(existing, items, increase=quantity > self._seat_count(existing), pay_when=pay_when)

    def _apply_change(self, existing: dict, items: list[dict], plan_slug: str, *, increase: bool) -> SubscriptionChange:
        change = self._change(existing, items, increase=increase, pay_when=PayWhen.NOW)
        if change.applied:
            stripe.Subscription.modify(existing['id'], metadata={**(existing.get('metadata') or {}), 'plan_slug': plan_slug})
        return change

    def _change(self, subscription: dict, items: list[dict], *, increase: bool, pay_when: str) -> SubscriptionChange:
        """More is paid now, before it applies, or with the next payment,
        as the buyer chose. Less applies now and refunds nothing, so seats
        or a plan can't be bought, spent and handed back."""
        if not increase:
            stripe.Subscription.modify(subscription['id'], items=items, proration_behavior='none')
            return SubscriptionChange(applied=True)
        if pay_when == PayWhen.NEXT_PAYMENT:
            stripe.Subscription.modify(subscription['id'], items=items, proration_behavior='create_prorations')
            return SubscriptionChange(applied=True)
        updated = stripe.Subscription.modify(
            subscription['id'],
            items=items,
            proration_behavior='always_invoice',
            payment_behavior='pending_if_incomplete',
            expand=['latest_invoice'],
        )
        if not updated.get('pending_update'):
            return SubscriptionChange(applied=True)
        invoice = updated.get('latest_invoice') or {}
        return SubscriptionChange(applied=False, payment_url=invoice.get('hosted_invoice_url') or '')

    def _quote(self, subscription: dict, items: list[dict]) -> ProrationPreview:
        """What `items` charge if paid now, which is only the change itself,
        and the regular payment after."""
        now = self._preview(subscription, items, 'always_invoice')
        regular = self._preview(subscription, items, 'create_prorations')
        return ProrationPreview(
            prorated_amount_cents=int(now.get('amount_due') or 0),
            currency=(now.get('currency') or CATALOG_CURRENCY).lower(),
            next_invoice_date=from_timestamp(regular.get('next_payment_attempt')),
            line_items=[
                ProrationLineItem(description=line.get('description') or '', amount_cents=int(line.get('amount') or 0))
                for line in self._lines(now)
            ],
            next_amount_cents=sum(
                int(line.get('amount') or 0) for line in self._lines(regular) if not self._is_proration(line)
            ),
        )

    @staticmethod
    def _preview(subscription: dict, items: list[dict], proration_behavior: str) -> dict:
        return stripe.Invoice.create_preview(
            subscription=subscription['id'],
            subscription_details={'items': items, 'proration_behavior': proration_behavior},
        )

    @staticmethod
    def _lines(invoice: dict) -> list[dict]:
        return (invoice.get('lines') or {}).get('data') or []

    @staticmethod
    def _is_proration(line: dict) -> bool:
        """A pro rata line, rather than the regular payment."""
        details = (line.get('parent') or {}).get('subscription_item_details') or {}
        return bool(details.get('proration'))

    @staticmethod
    def _nothing_today(quote: ProrationPreview) -> ProrationPreview:
        """A cheaper change applies with no refund, so it charges nothing now."""
        return replace(quote, prorated_amount_cents=0, line_items=[])

    def _is_dearer(self, subscription: dict, quote: ProrationPreview, resets_cycle: bool) -> bool:
        """Dearer by the regular payment. A new period is billed at once
        whatever we ask, so it is paid first like a dearer plan, which also
        credits the unused time."""
        return resets_cycle or quote.next_amount_cents > self._recurring_cents(subscription)
