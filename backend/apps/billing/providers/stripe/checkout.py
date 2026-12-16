"""`StripeCheckout` — every Stripe Checkout page we send a buyer to: a
plan, credits, trials, or what a dearer plan costs today."""

from __future__ import annotations

from typing import TYPE_CHECKING

import stripe

from utils.money import CATALOG_CURRENCY

from apps.billing.providers.checkout_copy import CheckoutCopy
from apps.billing.providers.checkout_kind import CheckoutKind
from apps.billing.providers.checkout_metadata import CheckoutMetadata

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['StripeCheckout']


class StripeCheckout:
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
        line_items: list[dict] = [{'price': self._price_id_for(plan_slug, interval), 'quantity': 1}]
        if extra_seats:
            line_items.append({'price': self._price_id_for(plan_slug, interval, kind='extra_seat'), 'quantity': extra_seats})
        if extra_trials:
            # No `recurring`, so Stripe charges it once, on the first invoice.
            line_items.append(self._one_off_item(CheckoutCopy.extra_trials(extra_trials), extra_trials_usd_cents))
        on_subscription = CheckoutMetadata.of(subject, plan_slug=plan_slug)
        subscription_data: dict = {'metadata': on_subscription}
        if trial_days:
            subscription_data['trial_period_days'] = trial_days
        metadata = CheckoutMetadata.of(
            subject, CheckoutKind.SUBSCRIPTION, plan_slug=plan_slug, **({'extra_trials': extra_trials} if extra_trials else {}),
        )
        session = stripe.checkout.Session.create(
            mode='subscription',
            customer=self.ensure_customer(subject),
            client_reference_id=metadata['org_id'],
            line_items=line_items,
            success_url=success_url,
            cancel_url=cancel_url,
            metadata=metadata,
            subscription_data=subscription_data,
        )
        return session['url']

    def create_credit_session(
        self, *, subject: 'BillingSubject', credits: int, success_url: str, cancel_url: str,
    ) -> str:
        # The rounded total as one line: a credit costs a fraction of a
        # cent, and Stripe's unit_amount takes whole cents.
        from apps.billing.services.credits.topup_quote_service import TopupQuoteService

        return self._payment_session(
            subject, CheckoutCopy.credits(credits), TopupQuoteService().usd_cents(subject, credits),
            CheckoutMetadata.of(subject, CheckoutKind.CREDITS, credits=credits),
            success_url=success_url, cancel_url=cancel_url,
        )

    def create_extra_trials_session(
        self, *, subject: 'BillingSubject', quantity: int, total_usd_cents: int, success_url: str, cancel_url: str,
    ) -> str:
        return self._payment_session(
            subject, CheckoutCopy.extra_trials(quantity), total_usd_cents,
            CheckoutMetadata.of(subject, CheckoutKind.EXTRA_TRIALS, quantity=quantity),
            success_url=success_url, cancel_url=cancel_url,
        )

    def create_plan_change_session(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None,
        amount_usd_cents: int, success_url: str,
    ) -> str:
        """Checkout makes the payment's invoice, so it is on record."""
        return self._payment_session(
            subject, CheckoutCopy.plan_change(plan_slug), amount_usd_cents,
            CheckoutMetadata.of(
                subject, CheckoutKind.PLAN_CHANGE, plan_slug=plan_slug, interval=interval, extra_seats=extra_seats,
            ),
            success_url=success_url, cancel_url=success_url, invoice=True,
        )

    def subscription_from_checkout(self, session: dict) -> dict | None:
        meta = session.get('metadata') or {}
        if meta.get('kind') != CheckoutKind.PLAN_CHANGE:
            return super().subscription_from_checkout(session)
        return self._apply_paid_change(session, meta)

    def _apply_paid_change(self, session: dict, meta: dict) -> dict:
        """What the Checkout took goes on the customer's balance, then the
        change is made as any dearer one is: its invoice is paid from that
        balance rather than the card, a move to yearly included."""
        from apps.billing.models import Subscription

        sub_id = Subscription.objects.get(organization_id=meta['org_id']).provider_subscription_id
        existing = stripe.Subscription.retrieve(sub_id)
        stripe.Customer.create_balance_transaction(
            existing['customer'], amount=-int(session.get('amount_total') or 0), currency=CATALOG_CURRENCY,
            description='Paid at checkout for a plan change', metadata={'checkout_session': session.get('id') or ''},
        )
        extra_seats = int(meta['extra_seats']) if meta.get('extra_seats') else None
        items = self._items_on_plan(existing, meta['plan_slug'], meta['interval'], extra_seats)
        self._apply_change(existing, items, meta['plan_slug'], increase=True)
        return self.retrieve_subscription(sub_id)

    def _payment_session(
        self, subject: 'BillingSubject', name: str, amount_cents: int, metadata: dict[str, str], *,
        success_url: str, cancel_url: str, invoice: bool = False,
    ) -> str:
        """A one-off Checkout for `amount_cents`, named `name`."""
        extra = {'invoice_creation': {'enabled': True}} if invoice else {}
        session = stripe.checkout.Session.create(
            mode='payment',
            customer=self.ensure_customer(subject),
            client_reference_id=metadata['org_id'],
            line_items=[self._one_off_item(name, amount_cents)],
            success_url=success_url,
            cancel_url=cancel_url,
            metadata=metadata,
            payment_intent_data={'metadata': metadata},
            **extra,
        )
        return session['url']

    @staticmethod
    def _one_off_item(name: str, amount_cents: int) -> dict:
        return {
            'price_data': {'currency': CATALOG_CURRENCY, 'product_data': {'name': name}, 'unit_amount': amount_cents},
            'quantity': 1,
        }
