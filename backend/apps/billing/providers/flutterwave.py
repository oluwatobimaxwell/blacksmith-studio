"""`FlutterwavePaymentProvider` — credit top-ups, charged in naira.

This is the ONLY file allowed to talk to Flutterwave's HTTP API, the
same rule `stripe.py` follows for the Stripe SDK. Everything a
credits-only naira provider does the same way as Paystack lives in
`hosted_credit.py`; what is left here is what Flutterwave does
differently.

**Why v3 and not v4.** v4 is the version Flutterwave documents today,
but it has no hosted checkout: its flow is `/customers` →
`/payment-methods` → `/charges`, and creating a card payment method
means collecting and encrypting card details ourselves. Our contract
here is `create_credit_session() -> str`, a URL to send a browser to,
which v3's Standard checkout returns directly. When v4 ships hosted
collection this file is the only thing that has to change.

**Trust.** Flutterwave does not sign the body — it echoes back a
static string in `verif-hash`. That makes the header proof of *who*
is calling and no proof at all of *what* they said, which is why the
shared re-query before crediting is load-bearing here rather than
defence in depth as it is for Paystack.

**Money.** Flutterwave quotes amounts in major units — naira, not
kobo — which is the opposite of Paystack and worth remembering.
`TopupQuoteService.minor_in` owns the arithmetic, the buyer's plan
discount included; this file does the last division at its own edge.

**Scope: credit top-ups only.** Flutterwave can do recurring billing
through Payment Plans, but nothing here creates one, so
`DEFAULT_PAYMENT_PROVIDER='flutterwave'` is only safe in credit mode
— which `billing.E002` enforces at boot.
"""

from __future__ import annotations

import hmac
import logging
from decimal import Decimal
from typing import TYPE_CHECKING
from uuid import uuid4

from django.conf import settings

from utils.money import Money

from apps.billing.enums import PaymentProvider as PaymentProviderEnum
from apps.billing.plans import topup_credits_for_usd_cents
from apps.billing.providers.base import NormalizedEvent, SignatureError
from apps.billing.providers.checkout_copy import CheckoutCopy
from apps.billing.providers.hosted_credit import (
    NAIRA_MIN_PURCHASE_USD_CENTS,
    REFERENCE_PREFIX,
    HostedCreditError,
    HostedCreditProvider,
)

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

logger = logging.getLogger(__name__)

CURRENCY = 'NGN'


class FlutterwaveError(HostedCreditError):
    """Flutterwave returned a transport error or a non-success body."""


class FlutterwavePaymentProvider(HostedCreditProvider):
    slug = PaymentProviderEnum.FLUTTERWAVE.value
    name = PaymentProviderEnum.FLUTTERWAVE.label
    blurb = 'Cards and bank transfer, charged in naira.'
    charge_currency = CURRENCY
    min_credits = topup_credits_for_usd_cents(NAIRA_MIN_PURCHASE_USD_CENTS)

    ERROR = FlutterwaveError
    API_BASE = 'https://api.flutterwave.com/v3'
    SECRET_SETTING = 'FLUTTERWAVE_SECRET_KEY'
    PAID_STATUS = 'successful'
    REFERENCE_FIELD = 'tx_ref'

    # ── vendor hooks ───────────────────────────────────────────────────

    def verify_path(self, reference: str, charge_id) -> str:
        """By the charge id Flutterwave minted, not by our reference."""
        return f'/transactions/{charge_id}/verify'

    def is_success_body(self, payload: dict) -> bool:
        return (payload.get('status') or '') == 'success'

    def metadata_of(self, verified: dict) -> dict:
        """Flutterwave calls it `meta`."""
        return verified.get('meta') or {}

    # ── webhook ────────────────────────────────────────────────────────

    def verify_webhook(self, payload: bytes, headers: dict) -> dict:
        """Compare the `verif-hash` header against the configured secret.

        `FLUTTERWAVE_WEBHOOK_SECRET` is the value Flutterwave's
        dashboard calls the **Secret hash**, set beside the webhook
        URL.

        Compared with `compare_digest` because a plain `==` on a
        shared secret leaks its prefix through timing.
        """
        expected = settings.FLUTTERWAVE_WEBHOOK_SECRET
        if not expected:
            raise SignatureError('FLUTTERWAVE_WEBHOOK_SECRET not configured')

        sent = headers.get('verif-hash') or ''
        if not hmac.compare_digest(sent, expected):
            raise SignatureError('verif-hash did not match')

        try:
            return self.parse_body(payload)
        except ValueError as exc:
            raise SignatureError(f'Webhook body was not JSON: {exc}') from exc

    def parse_event(self, raw_event: dict) -> NormalizedEvent:
        ref = self.event_ref(raw_event)
        data = raw_event.get('data') or {}

        if ref.type != 'charge.completed':
            return self.unknown_event(ref, raw_event)

        charge_id = data.get('id')
        if not charge_id:
            logger.warning('Flutterwave charge.completed carried no id')
            return self.unknown_event(ref, raw_event)

        return self.credit_event(
            ref, raw_event,
            reference=data.get('tx_ref') or str(charge_id),
            charge_id=charge_id,
        )

    def event_ref(self, raw_event: dict):
        """v3 sends the event name under `event`, and older payloads
        under `event.type`."""
        raw = raw_event
        if not raw.get('event') and raw.get('event.type'):
            raw = {**raw_event, 'event': raw_event['event.type']}
        return super().event_ref(raw)

    # ── checkout ───────────────────────────────────────────────────────

    def create_credit_session(
        self,
        *,
        subject: 'BillingSubject',
        credits: int,
        success_url: str,
        cancel_url: str,
    ) -> str:
        """Mint a hosted Standard checkout link for a credit pack.

        `cancel_url` is accepted to satisfy the provider contract and
        cannot be honoured: Flutterwave takes a single `redirect_url`
        and sends the customer there whatever the outcome, with the
        result in the query string. The frontend already reads that
        landing page's status, so a cancelled payment comes back to
        the success URL and shows as cancelled rather than 404ing on a
        route Flutterwave was never told about.
        """
        org = subject.organization
        body = {
            'tx_ref': f'{REFERENCE_PREFIX}{uuid4().hex}',
            # Naira — the major unit, and the opposite of Paystack.
            'amount': str(self._naira_for(subject, credits)),
            'currency': CURRENCY,
            'redirect_url': success_url,
            'customer': {
                'email': org.billing_email,
                'name': org.name,
            },
            'customizations': self._customizations(credits, org.name),
            'meta': self.credit_meta(subject, credits),
        }

        payload = self.post('/payments', body)
        link = (payload.get('data') or {}).get('link')
        if not link:
            raise FlutterwaveError('Flutterwave returned no checkout link')
        return link

    def _naira_for(self, subject: 'BillingSubject', credits: int) -> Decimal:
        """What `credits` costs this workspace in naira, to the kobo."""
        from apps.billing.services.credits.topup_quote_service import TopupQuoteService

        return Money.to_major(TopupQuoteService().minor_in(subject, credits, CURRENCY), CURRENCY)

    @staticmethod
    def _customizations(credits: int, org_name: str) -> dict:
        """What Flutterwave shows on its own checkout page.

        Describes the purchase, which is what a buyer needs to
        recognise the charge on a page they did not navigate to. It
        was briefly configurable — a title, a description and a logo
        off settings — on the theory that a deployment would rather
        put its own name there. It would not: the header on that page
        is the Flutterwave account's registered business name, which
        no API field overrides, so the settings moved nothing and were
        three env vars to carry.
        """
        return {
            'title': CheckoutCopy.credits(credits),
            'description': f'Credit top-up for {org_name}',
        }
