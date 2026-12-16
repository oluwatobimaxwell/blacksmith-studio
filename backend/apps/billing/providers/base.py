"""The shapes every provider speaks: the normalized webhook event and
the proration preview.

Every provider — Stripe, Flutterwave and Paystack — hands the webhook
dispatcher the same `NormalizedEvent`. What a provider *is* and can
*do* lives in `capabilities/`.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Literal


@dataclass(frozen=True)
class ProrationLineItem:
    description: str
    amount_cents: int


@dataclass(frozen=True)
class ProrationPreview:
    """What a change to the subscription costs, shown before the buyer
    confirms. An increase is charged today, pro rata; a decrease is not
    refunded, so it charges nothing today."""

    #: Charged today. Never negative.
    prorated_amount_cents: int
    currency: str
    next_invoice_date: datetime | None
    #: What today's charge is made of.
    line_items: list[ProrationLineItem] = field(default_factory=list)
    #: The payment on `next_invoice_date`, at the new price.
    next_amount_cents: int = 0


@dataclass(frozen=True)
class SubscriptionChange:
    """What became of a change. An increase is paid before it applies:
    until then `applied` is false and `payment_url` is where the buyer
    finishes paying (a card check, or another card)."""

    applied: bool
    payment_url: str = ''
    #: Where to pay for trials bought with a plan change, once it applied.
    trials_payment_url: str = ''


# Canonical event kinds the dispatcher knows how to route. Each
# provider's `parse_event` maps its native event types onto these.
EventKind = Literal[
    'subscription_updated',
    'checkout_completed_subscription',
    'checkout_completed_credits',
    'checkout_completed_extra_trials',
    'invoice_paid',
    'invoice_payment_failed',
    'payment_method_attached',
    'payment_method_detached',
    'charge_refunded',
    'unknown',
]


@dataclass(frozen=True)
class SubjectRef:
    """How to look up a `BillingSubject` from a provider event.

    Providers stash `org_id` or `user_id` in their session metadata
    when we create checkout sessions in PR-2.2/2.3; the dispatcher
    resolves the ref back to a subject when handling events.
    """
    kind: Literal['user', 'organization']
    id: str


@dataclass(frozen=True)
class EventRef:
    """Identity of a raw webhook body, read before it is parsed.

    The webhook view needs an idempotency key *before* it dispatches,
    and only the provider knows where its payloads keep one. Stripe
    puts an event id at the top level; Flutterwave v3 sends no event
    id at all and has to synthesise one from the charge. Reading
    `raw_event['id']` in the view worked only because Stripe was the
    only provider — every Flutterwave webhook would have keyed the
    ledger on `''`, collapsed onto one row, and been skipped as
    already-processed from the second event onward.
    """

    id: str
    type: str


@dataclass(frozen=True)
class NormalizedEvent:
    provider: str
    external_event_id: str
    event_type: str
    kind: EventKind
    subject_ref: SubjectRef | None
    payload: dict

    @property
    def object(self) -> dict:
        """What the event is about: the checkout, invoice, charge or subscription."""
        return (self.payload.get('data') or {}).get('object') or {}


class SignatureError(Exception):
    """Webhook signature verification failed. The view returns 400 so
    misconfigured webhooks surface loudly rather than silently
    succeeding."""
