"""`HostedCreditProvider` — the shape both naira providers share.

Flutterwave and Paystack do the same job in the same way: take a
credit top-up in naira on a hosted page of their own and tell us about
it by webhook. Written out twice, that was some two hundred identical
lines — the canonical envelope `CreditPurchaseService` reads, the
re-query that guards it, and the transport.

Duplicated, those lines are worse than long. The envelope is a
contract three adapters have to agree on, and the re-query is the most
security-relevant thing either provider does. Fixing either in one copy
and not the other is a silent divergence in code that moves money.

Neither offers subscriptions here: they are `PaymentProvider` plus
`CreditCheckout`. Paystack adds plans in its own package.

What stays with the vendor is what actually differs, and each
subclass is roughly that list: how a webhook proves it is genuine,
what its checkout request looks like, what it does with the return
URL, and whether it quotes major or minor units. Those are not
different spellings of one idea — Paystack signs the body with
HMAC-SHA512 while Flutterwave echoes a static hash, which is a
different security property, not a different algorithm name.

Subclasses fill in the hooks under "vendor contract" below.
"""

from __future__ import annotations

import json
import logging
from typing import TYPE_CHECKING

from django.conf import settings

from utils.money import CATALOG_CURRENCY, Money

from apps.billing.plans import topup_price_usd_cents
from apps.billing.providers.base import EventRef, NormalizedEvent, SubjectRef
from apps.billing.providers.capabilities import CreditCheckout, PaymentProvider
from apps.billing.providers.checkout_kind import CheckoutKind
from apps.billing.providers.checkout_metadata import CheckoutMetadata
from apps.billing.providers.rest_vendor_client import RestVendorClient, RestVendorError

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

logger = logging.getLogger(__name__)

# The smallest top-up a naira provider takes, in USD cents. Shared on
# purpose: a buyer choosing between two ways to pay the same money
# should not find that one of them moves the minimum. A provider with
# a reason to differ overrides it and says why.
NAIRA_MIN_PURCHASE_USD_CENTS = 250  # 500 credits

# `reference` / `tx_ref` must be unique per attempt. One prefix across
# both providers, so anything reconciling by it — a support query, a
# ledger sweep — matches every top-up this app has ever started.
REFERENCE_PREFIX = 'blk-cr-'

class HostedCreditError(RestVendorError):
    """The vendor returned a transport error or a non-success body."""


class HostedCreditProvider(RestVendorClient, PaymentProvider, CreditCheckout):
    """Credit top-ups on a vendor-hosted page, in a single currency."""

    # ── vendor contract ────────────────────────────────────────────────

    ERROR = HostedCreditError

    #: What the vendor calls a transaction that actually paid.
    PAID_STATUS: str

    #: Where our own reference lives on a verified transaction — the
    #: id we minted, as opposed to the vendor's own numeric one.
    REFERENCE_FIELD: str

    @classmethod
    def is_configured(cls) -> bool:
        return bool(getattr(settings, cls.SECRET_SETTING, ''))

    # ── hooks with a default ───────────────────────────────────────────

    def verify_path(self, reference: str, charge_id) -> str:
        """The vendor's verify endpoint for one transaction."""
        raise NotImplementedError

    def metadata_of(self, verified: dict) -> dict:
        """Our own metadata, off a verified transaction."""
        return verified.get('metadata') or {}

    # ── webhook ────────────────────────────────────────────────────────

    def event_ref(self, raw_event: dict) -> EventRef:
        """Synthesise the idempotency key neither vendor sends.

        Both describe a charge and carry no event id of their own.
        Qualifying the charge with the event name keeps a later refund
        on its own ledger row instead of being swallowed as a replay
        of the payment.
        """
        data = raw_event.get('data') or {}
        event_type = raw_event.get('event') or ''
        charge_id = data.get('id') or data.get(self.REFERENCE_FIELD) or ''
        return EventRef(
            id=f'{event_type}:{charge_id}' if charge_id else '',
            type=event_type,
        )

    def credit_event(
        self, ref: EventRef, raw_event: dict, *, reference: str, charge_id,
    ) -> NormalizedEvent:
        """Verify a charge and normalize it into a credit purchase.

        The webhook is re-queried before anyone is credited. For a
        vendor whose header only proves *who* called, that is the only
        thing establishing what was paid; for one that signs the body
        it is defence in depth. Either way the money is taken from the
        API's answer, never from the payload that arrived.

        Anything we cannot stand behind is downgraded to `'unknown'`,
        which the dispatcher logs and drops.
        """
        verified = self.verify_transaction(reference, charge_id)
        if verified is None:
            return self.unknown_event(ref, raw_event)
        return self.credit_event_from(ref, raw_event, verified)

    def credit_event_from(self, ref: EventRef, raw_event: dict, verified: dict) -> NormalizedEvent:
        """A transaction already verified as paid, as a credit purchase."""
        meta = self.metadata_of(verified)
        if meta.get('kind') != CheckoutKind.CREDITS:
            # A charge we didn't originate here — a payment link
            # someone made by hand, say. Not ours to credit.
            return self.unknown_event(ref, raw_event)

        org_id = meta.get('org_id')
        return NormalizedEvent(
            provider=self.slug,
            external_event_id=ref.id,
            event_type=ref.type,
            kind='checkout_completed_credits',
            subject_ref=(
                SubjectRef(kind='organization', id=str(org_id))
                if org_id else None
            ),
            payload=self.as_credit_envelope(verified, meta),
        )

    def verify_transaction(self, reference: str, charge_id) -> dict | None:
        """Fetch a transaction and return it only if it really paid.

        Returns `None` — rather than raising — for the ordinary
        outcomes: a failed or abandoned charge, or a currency we never
        quote. Those aren't faults, they're just not credits.
        """
        try:
            payload = self.get(self.verify_path(reference, charge_id))
        except HostedCreditError:
            logger.exception('%s verify failed for %s', self.slug, reference)
            return None

        txn = payload.get('data') or {}
        if txn.get('status') != self.PAID_STATUS:
            logger.info(
                '%s transaction %s is %r, not crediting',
                self.slug, reference, txn.get('status'),
            )
            return None
        if (txn.get('currency') or '').upper() != self.charge_currency:
            logger.warning(
                '%s transaction %s came back in %r, expected %s',
                self.slug, reference, txn.get('currency'), self.charge_currency,
            )
            return None
        return txn

    @staticmethod
    def credit_meta(subject: 'BillingSubject', credits: int) -> dict:
        """What the vendor echoes back on the verify response. It is the
        only thread tying the charge to a workspace, so the webhook has no
        other way to know whose wallet to credit; the discount is the one
        the price was quoted at, so the envelope states what was charged."""
        from apps.billing.services.credits.topup_quote_service import TopupQuoteService

        return CheckoutMetadata.of(
            subject, CheckoutKind.CREDITS,
            credits=credits, discount_percent=TopupQuoteService().discount_percent(subject),
        )

    def as_credit_envelope(self, verified: dict, meta: dict) -> dict:
        """Reshape a verified transaction into the canonical envelope.

        `CreditPurchaseService` reads `data.object` with Stripe's field
        names. That shape is the dispatcher's contract rather than
        Stripe's private business — `base.py` says every provider
        "speaks the same NormalizedEvent" — so translating here is the
        adapter's job.

        `amount_total` is the **USD** price quoted, not the naira
        charged: `CreditPurchase.amount_paid_cents` has no currency
        column, and mixing another currency into it would corrupt
        every total computed across providers. What was actually taken
        is recoverable from the vendor via the reference stored beside
        it.
        """
        credits = int(meta.get('credits') or 0)
        discount = int(meta.get('discount_percent') or 0)
        return {
            'data': {
                'object': {
                    'id': verified.get(self.REFERENCE_FIELD) or '',
                    'metadata': meta,
                    'amount_total': topup_price_usd_cents(credits, discount),
                    'payment_intent': str(verified.get('id') or ''),
                },
            },
        }

    def _catalog_cents(self, amount_minor: int) -> int:
        """An amount the vendor charged, back in the catalog's cents, for
        one with no catalog price on record."""
        return Money.convert_minor(amount_minor, CATALOG_CURRENCY, from_currency=self.charge_currency)

    # ── parsing helper ─────────────────────────────────────────────────

    @staticmethod
    def parse_body(payload: bytes):
        """The webhook body, or a `ValueError` for the caller to turn
        into a signature failure."""
        return json.loads(payload or b'{}')
