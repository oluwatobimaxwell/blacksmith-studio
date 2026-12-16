"""`PaystackPaymentProvider` — credit top-ups and plans, charged in naira.

The `paystack` package is the ONLY code allowed to talk to Paystack's
HTTP API, the same rule `stripe.py` and `flutterwave.py` follow for
theirs. What a credits-only naira provider does the same way as
Flutterwave lives in `hosted_credit.py`; plans live in the mixins beside
this file, and the design in `docs/paystack-subscriptions.md`.

**Money.** Paystack quotes **kobo**, the minor unit; Flutterwave quotes
naira. The same ₦7,000 charge is `700000` here and `7000` there.

**Metadata.** It comes back as sent for an object, but a transaction
started elsewhere can carry a bare string.

**Plans are switched on by `PAYSTACK_SUBSCRIPTIONS_ENABLED`.** Off,
Paystack sells top-ups only and is no `SubscriptionBilling`, `SeatBilling`
or `PriceSync`; `Capability.of` refuses it as one.
"""

from __future__ import annotations

import json
from typing import TYPE_CHECKING

from django.conf import settings

from apps.billing.enums import PaymentProvider as PaymentProviderEnum
from apps.billing.plans import topup_credits_for_usd_cents
from apps.billing.providers.capabilities import CreditCheckout, PriceSync, SeatBilling, SubscriptionBilling
from apps.billing.providers.hosted_credit import (
    NAIRA_MIN_PURCHASE_USD_CENTS,
    REFERENCE_PREFIX,
    HostedCreditError,
    HostedCreditProvider,
)
from apps.billing.providers.paystack.changes import PaystackChanges
from apps.billing.providers.paystack.constants import CURRENCY
from apps.billing.providers.paystack.prices import PaystackPrices
from apps.billing.providers.paystack.subscriptions import PaystackSubscriptions
from apps.billing.providers.paystack.vendor_subscriptions import PaystackVendorSubscriptions
from apps.billing.providers.paystack.webhooks import PaystackWebhooks

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['PaystackError', 'PaystackPaymentProvider']


class PaystackError(HostedCreditError):
    """Paystack returned a transport error or a non-success body."""


class PaystackPaymentProvider(
    PaystackWebhooks, PaystackSubscriptions, PaystackChanges, PaystackVendorSubscriptions, PaystackPrices,
    HostedCreditProvider, SubscriptionBilling, SeatBilling, PriceSync,
):
    slug = PaymentProviderEnum.PAYSTACK.value
    name = PaymentProviderEnum.PAYSTACK.label
    blurb = 'Cards, bank transfer and USSD, charged in naira.'
    charge_currency = CURRENCY
    min_credits = topup_credits_for_usd_cents(NAIRA_MIN_PURCHASE_USD_CENTS)

    ERROR = PaystackError
    API_BASE = 'https://api.paystack.co'
    SECRET_SETTING = 'PAYSTACK_SECRET_KEY'
    PAID_STATUS = 'success'
    REFERENCE_FIELD = 'reference'

    #: No event when a renewal moves the period or a cancelled one ends.
    PUSHES_SUBSCRIPTION_CHANGES = False
    #: Paystack only stops renewal, and can't prorate seats.
    CANCELS_NOW = False
    PAYS_SEATS_NOW = False

    @classmethod
    def switched_on(cls, capability: type) -> bool:
        return capability is CreditCheckout or bool(getattr(settings, 'PAYSTACK_SUBSCRIPTIONS_ENABLED', False))

    # ── vendor hooks ───────────────────────────────────────────────────

    def verify_path(self, reference: str, charge_id) -> str:
        return f'/transaction/verify/{reference}'

    def is_success_body(self, payload: dict) -> bool:
        """A boolean `status`, where Flutterwave uses the string 'success'.
        A 200 carrying `status: false` is a refusal."""
        return bool(payload.get('status'))

    def metadata_of(self, verified: dict) -> dict:
        """Anything we cannot read as a mapping is no metadata at all,
        rather than a crashed webhook."""
        meta = verified.get('metadata')
        if isinstance(meta, str):
            try:
                meta = json.loads(meta)
            except ValueError:
                return {}
        return meta if isinstance(meta, dict) else {}

    # ── credits ────────────────────────────────────────────────────────

    def create_credit_session(
        self, *, subject: 'BillingSubject', credits: int, success_url: str, cancel_url: str,
    ) -> str:
        """`cancel_url` can't be honoured: Paystack sends the buyer to one
        `callback_url` after any completed attempt, paid or declined."""
        from apps.billing.services.credits.topup_quote_service import TopupQuoteService

        return self.hosted_payment(
            subject,
            amount_kobo=TopupQuoteService().minor_in(subject, credits, self.charge_currency),
            reference_prefix=REFERENCE_PREFIX,
            metadata=self.credit_meta(subject, credits),
            success_url=success_url,
        )
