"""A stand-in for Paystack's API: answers by method and path, and keeps
every call so a test can read what was asked."""

from __future__ import annotations

from contextlib import contextmanager
from datetime import timedelta
from unittest import mock

from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import PlanPrice, ProviderPrice, Subscription
from apps.billing.providers.paystack import PaystackError, PaystackPaymentProvider
from apps.billing.services import WebhookDispatcher

SETTINGS = {'PAYSTACK_SECRET_KEY': 'sk_test_x', 'NGN_PER_USD': 1400, 'PAYSTACK_SUBSCRIPTIONS_ENABLED': True}


class PaystackStub:
    def __init__(self) -> None:
        #: `(method, path prefix)` → the body `data`, or an exception to raise.
        self.routes: dict[tuple[str, str], object] = {}
        #: `(method, path, body)` for every call, oldest first.
        self.calls: list[tuple[str, str, dict | None]] = []

    def on(self, method: str, path: str, data) -> PaystackStub:
        self.routes[(method, path)] = data
        return self

    def sent(self, method: str, path: str) -> list[dict | None]:
        """Bodies sent to exactly `path`, its query string aside."""
        return [body for m, p, body in self.calls if m == method and p.split('?')[0] == path]

    @contextmanager
    def serving(self):
        def answer(provider, method, path, **kwargs):
            self.calls.append((method, path, kwargs.get('json')))
            matches = [key for key in self.routes if key[0] == method and path.startswith(key[1])]
            if not matches:
                raise PaystackError(f'stub has no route for {method} {path}')
            data = self.routes[max(matches, key=lambda key: len(key[1]))]
            if isinstance(data, Exception):
                raise data
            return {'status': True, 'data': data}

        with mock.patch.object(PaystackPaymentProvider, 'request', autospec=True, side_effect=answer):
            yield self


def vendor_subscription(code: str, plan_code: str, *, status: str = 'active', next_payment_date: str | None,
                        interval: str = 'monthly', amount: int = 0) -> dict:
    """What `GET /subscription/:code` answers."""
    return {
        'subscription_code': code,
        'email_token': f'tok-{code}',
        'status': status,
        'amount': amount,
        'next_payment_date': next_payment_date,
        'plan': {'plan_code': plan_code, 'interval': interval, 'amount': amount},
        'authorization': {'authorization_code': 'AUTH_saved', 'reusable': True},
        'customer': {'id': 77, 'customer_code': 'CUS_1', 'email': 'pay@example.com'},
    }


def paystack_price(slug: str, code: str, *, interval: str = 'month', seats: int = 0) -> ProviderPrice:
    plan_price = PlanPrice.objects.get(plan__slug=slug, kind='plan', interval=interval, currency='usd')
    cents = plan_price.amount_minor * (12 if interval == 'year' else 1)
    return ProviderPrice.objects.create(
        plan_price=plan_price, provider='paystack', external_id=code, amount_minor=cents * 1400,
        catalog_amount_minor=cents, extra_seats=seats,
    )


def iso(days: int) -> str:
    return (timezone.now() + timedelta(days=days)).isoformat()


def on_paystack(subject, code: str = 'SUB_1', *, price: ProviderPrice, days_left: int = 20) -> Subscription:
    sub = subject.subscription
    sub.plan_slug = price.plan_price.plan.slug
    sub.status = SubscriptionStatus.ACTIVE
    sub.provider = 'paystack'
    sub.provider_subscription_id = code
    sub.provider_customer_id = 'CUS_1'
    sub.provider_price = price
    sub.current_period_end = timezone.now() + timedelta(days=days_left)
    sub.save()
    return sub


def dispatch(raw: dict) -> None:
    WebhookDispatcher().dispatch(PaystackPaymentProvider().parse_event(raw))
