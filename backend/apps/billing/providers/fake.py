"""`FakePaymentProvider` — every capability, in memory.

For tests and for running the app without vendor keys. Registered only
when `BILLING_FAKE_PROVIDER` is on, which a startup check refuses outside
`DEBUG`. Nothing leaves the process: sessions are URLs on `fake.pay`,
prices are ids in a class-level ledger, and every call is journaled so
a test can read what was asked.
"""

from __future__ import annotations

import json
from typing import TYPE_CHECKING, ClassVar
from uuid import uuid4

from django.conf import settings

from utils.money import CATALOG_CURRENCY

from apps.billing.exceptions import NoProviderSubscription
from apps.billing.providers.base import (
    EventKind,
    EventRef,
    NormalizedEvent,
    ProrationPreview,
    SignatureError,
    SubjectRef,
    SubscriptionChange,
)
from apps.billing.providers.capabilities import (
    CreditCheckout,
    PaymentProvider,
    PriceRequest,
    PriceSync,
    SeatBilling,
    SubscriptionBilling,
)

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['FakePaymentProvider']

_KINDS: frozenset[str] = frozenset(EventKind.__args__)  # type: ignore[attr-defined]


class FakePaymentProvider(PaymentProvider, CreditCheckout, SubscriptionBilling, SeatBilling, PriceSync):
    slug = 'fake'
    name = 'Test payments'
    blurb = 'No money moves. For development and tests.'
    charge_currency = 'USD'
    min_credits = 1
    PRICE_CURRENCIES = frozenset({'USD', 'NGN'})

    #: The signature a genuine fake webhook carries.
    SIGNATURE = 'fake-signature'
    CHECKOUT_BASE = 'https://fake.pay'

    #: `(method, details)` for every call, oldest first.
    journal: ClassVar[list[tuple[str, dict]]] = []
    #: external price id → `(request, active)`.
    prices: ClassVar[dict[str, tuple[PriceRequest, bool]]] = {}

    #: What the next paid change comes back as; a test sets it to one
    #: waiting on payment.
    next_change: ClassVar[SubscriptionChange] = SubscriptionChange(applied=True)

    @classmethod
    def reset(cls) -> None:
        cls.journal.clear()
        cls.prices.clear()
        cls.next_change = SubscriptionChange(applied=True)

    @classmethod
    def is_configured(cls) -> bool:
        return bool(getattr(settings, 'BILLING_FAKE_PROVIDER', False))

    # ── webhook ────────────────────────────────────────────────────────

    def verify_webhook(self, payload: bytes, headers: dict) -> dict:
        if headers.get('x-fake-signature') != self.SIGNATURE:
            raise SignatureError('x-fake-signature did not match')
        try:
            return json.loads(payload or b'{}')
        except ValueError as exc:
            raise SignatureError(f'Webhook body was not JSON: {exc}') from exc

    def event_ref(self, raw_event: dict) -> EventRef:
        return EventRef(id=str(raw_event.get('id') or ''), type=str(raw_event.get('type') or ''))

    def parse_event(self, raw_event: dict) -> NormalizedEvent:
        ref = self.event_ref(raw_event)
        kind = raw_event.get('kind')
        if kind not in _KINDS or kind == 'unknown':
            return self.unknown_event(ref, raw_event)
        org_id = raw_event.get('org_id')
        return NormalizedEvent(
            provider=self.slug,
            external_event_id=ref.id,
            event_type=ref.type,
            kind=kind,
            subject_ref=SubjectRef(kind='organization', id=str(org_id)) if org_id else None,
            payload=raw_event,
        )

    # ── credits ────────────────────────────────────────────────────────

    def create_credit_session(self, *, subject: 'BillingSubject', credits: int, success_url: str, cancel_url: str) -> str:
        return self._session('credits', subject, credits=credits)

    # ── subscriptions ──────────────────────────────────────────────────

    def create_subscription_session(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str,
        success_url: str, cancel_url: str, trial_days: int = 0,
        extra_seats: int = 0, extra_trials: int = 0, extra_trials_usd_cents: int = 0,
    ) -> str:
        return self._session(
            'subscription', subject, plan_slug=plan_slug, interval=interval,
            extra_seats=extra_seats, extra_trials=extra_trials, extra_trials_usd_cents=extra_trials_usd_cents,
        )

    def cancel_subscription(self, *, subject: 'BillingSubject', at_period_end: bool) -> None:
        sub_id = subject.subscription.provider_subscription_id
        if sub_id:
            self._record('cancel_subscription', id=sub_id, at_period_end=at_period_end)

    def retrieve_subscription(self, subscription_id: str) -> dict:
        self._record('retrieve_subscription', id=subscription_id)
        return {'id': subscription_id, 'status': 'active', 'metadata': {}}

    def update_customer_email(self, customer_id: str, email: str) -> None:
        self._record('update_customer_email', id=customer_id, email=email)

    def create_portal_session(self, *, subject: 'BillingSubject', return_url: str) -> str:
        return self._session('portal', subject)

    def preview_subscription_change(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> ProrationPreview:
        if not subject.subscription.provider_subscription_id:
            raise NoProviderSubscription()
        self._record('preview_subscription_change', plan_slug=plan_slug, interval=interval, extra_seats=extra_seats)
        return ProrationPreview(prorated_amount_cents=0, currency=CATALOG_CURRENCY, next_invoice_date=None)

    def create_plan_change_session(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None,
        amount_usd_cents: int, success_url: str,
    ) -> str:
        return self._session(
            'plan_change', subject, plan_slug=plan_slug, interval=interval, amount_usd_cents=amount_usd_cents,
        )

    def move_to_price(self, *, subject: 'BillingSubject', price_id: str) -> None:
        sub_id = subject.subscription.provider_subscription_id
        if sub_id:
            self._record('move_to_price', id=sub_id, price_id=price_id)

    def apply_subscription_change(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> SubscriptionChange:
        if not subject.subscription.provider_subscription_id:
            raise NoProviderSubscription()
        self._record('apply_subscription_change', plan_slug=plan_slug, interval=interval, extra_seats=extra_seats)
        return self.next_change

    # ── extra seats ────────────────────────────────────────────────────

    def preview_extra_seats(self, *, subject: 'BillingSubject', quantity: int) -> ProrationPreview:
        if not subject.subscription.provider_subscription_id:
            raise NoProviderSubscription()
        self._record('preview_extra_seats', quantity=quantity)
        return ProrationPreview(prorated_amount_cents=0, currency=CATALOG_CURRENCY, next_invoice_date=None)

    def set_extra_seats(self, *, subject: 'BillingSubject', quantity: int, pay_when: str) -> SubscriptionChange:
        if not subject.subscription.provider_subscription_id:
            raise NoProviderSubscription()
        self._record('set_extra_seats', quantity=quantity, pay_when=pay_when)
        return self.next_change

    def create_extra_trials_session(
        self, *, subject: 'BillingSubject', quantity: int, total_usd_cents: int, success_url: str, cancel_url: str,
    ) -> str:
        return self._session('extra_trials', subject, quantity=quantity, total_usd_cents=total_usd_cents)

    # ── prices ─────────────────────────────────────────────────────────

    def _create_price(self, request: PriceRequest) -> str:
        external_id = f'price_{uuid4().hex[:12]}'
        type(self).prices[external_id] = (request, True)
        self._record('create_price', id=external_id, plan_slug=request.plan_slug, kind=request.kind)
        return external_id

    def _retire_price(self, external_id: str) -> None:
        request, _ = type(self).prices[external_id]
        type(self).prices[external_id] = (request, False)
        self._record('retire_price', id=external_id)

    # ── journal ────────────────────────────────────────────────────────

    def _session(self, kind: str, subject: 'BillingSubject', **details) -> str:
        session_id = uuid4().hex[:12]
        self._record(f'{kind}_session', org_id=str(subject.organization.pk), session=session_id, **details)
        return f'{self.CHECKOUT_BASE}/{kind}/{session_id}'

    def _record(self, method: str, **details) -> str:
        type(self).journal.append((method, details))
        return details.get('id', '')
