"""`PaystackShapes` — Paystack's subscription and invoice, in the shape
the sync services read.

`SubscriptionSyncService` and `InvoiceSyncService` read Stripe's field
names. That shape is the dispatcher's contract rather than Stripe's
private business, the same as the credit envelope in `hosted_credit.py`,
so translating is the adapter's job.

Every amount we hold is in the catalog's USD cents, whoever charged it:
`Invoice` totals are summed across providers as revenue, so naira never
reaches them. What Paystack actually took is on Paystack, by reference.
"""

from __future__ import annotations

from datetime import datetime

from utils.money import CATALOG_CURRENCY

from apps.billing.enums import InvoiceStatus, SubscriptionStatus
from apps.billing.providers.paystack.billing_period import BillingPeriod

__all__ = ['PaystackShapes']


class PaystackShapes:
    STATUSES = {
        'active': SubscriptionStatus.ACTIVE,
        'non-renewing': SubscriptionStatus.ACTIVE,
        'attention': SubscriptionStatus.PAST_DUE,
    }
    #: Disabled or out of invoices. Paid time is kept until the period ends.
    ENDED = frozenset({'complete', 'completed', 'cancelled'})

    @classmethod
    def subscription(
        cls, vendor: dict, *, plan_slug: str | None, extra_seats: int,
        known_period_end: datetime | None, now: datetime,
    ) -> dict:
        plan = vendor.get('plan') or {}
        plan_code = plan.get('plan_code') or ''
        raw = vendor.get('status') or ''
        end = BillingPeriod.parse(vendor.get('next_payment_date')) or known_period_end
        start = BillingPeriod.start_of(end, plan.get('interval') or '') if end else None
        if raw in cls.ENDED:
            still_paid = bool(end and end > now)
            status = SubscriptionStatus.ACTIVE if still_paid else SubscriptionStatus.CANCELED
            ending = still_paid
        else:
            status = cls.STATUSES.get(raw, SubscriptionStatus.ACTIVE)
            ending = raw == 'non-renewing'
        items = [{'price': {'id': plan_code, 'metadata': {'kind': 'plan'}}, 'quantity': 1}]
        if extra_seats:
            items.append({'price': {'id': f'{plan_code}:seats', 'metadata': {'kind': 'extra_seat'}}, 'quantity': extra_seats})
        return {
            'id': vendor.get('subscription_code') or '',
            'status': status,
            'current_period_start': cls._timestamp(start),
            'current_period_end': cls._timestamp(end),
            'cancel_at_period_end': ending,
            'trial_end': None,
            'customer': (vendor.get('customer') or {}).get('customer_code') or '',
            'metadata': {'plan_slug': plan_slug} if plan_slug else {},
            'items': {'data': items},
        }

    @classmethod
    def invoice(cls, data: dict, *, usd_cents: int, description: str) -> dict:
        paid = bool(data.get('paid')) or data.get('status') == 'success'
        code = data.get('invoice_code') or str(data.get('id') or '')
        return {
            'data': {
                'object': {
                    'id': code,
                    'number': code,
                    'status': InvoiceStatus.PAID if paid else InvoiceStatus.OPEN,
                    'amount_due': usd_cents,
                    'amount_paid': usd_cents if paid else 0,
                    'currency': CATALOG_CURRENCY,
                    'period_start': cls._timestamp(BillingPeriod.parse(data.get('period_start'))),
                    'period_end': cls._timestamp(BillingPeriod.parse(data.get('period_end'))),
                    'subscription': (data.get('subscription') or {}).get('subscription_code') or '',
                    'customer': (data.get('customer') or {}).get('customer_code') or '',
                    'lines': {'data': [{'id': code, 'description': description, 'amount': usd_cents, 'quantity': 1}]},
                },
            },
        }

    @staticmethod
    def payment_invoice(verified: dict, meta: dict) -> dict:
        """A payment we started (a plan's first payment, or what a plan
        change costs today) as a paid invoice. Paystack raises no invoice
        for either."""
        reference = verified.get('reference') or ''
        usd_cents = int(meta.get('usd_cents') or 0)
        return {
            'id': reference,
            'number': reference,
            'status': InvoiceStatus.PAID,
            'amount_due': usd_cents,
            'amount_paid': usd_cents,
            'currency': CATALOG_CURRENCY,
            'customer': (verified.get('customer') or {}).get('customer_code') or '',
            'lines': {'data': [
                {'id': reference, 'description': meta.get('description') or '', 'amount': usd_cents, 'quantity': 1},
            ]},
        }

    @staticmethod
    def _timestamp(moment: datetime | None) -> int | None:
        return int(moment.timestamp()) if moment else None
