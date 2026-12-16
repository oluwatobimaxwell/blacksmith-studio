"""`PaymentProvider` — what every payment provider is.

Identity, credentials, webhooks and customers. What a provider can
*do* beyond that comes from the capabilities it inherits:
`CreditCheckout`, `SubscriptionBilling`, `PriceSync`. Adding a provider
is a file in `providers/` that subclasses this and the capabilities it
offers, and one `register_provider` call.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import ClassVar

from apps.billing.providers.base import EventRef, NormalizedEvent

__all__ = ['PaymentProvider']


class PaymentProvider(ABC):
    slug: ClassVar[str]

    #: The vendor's own name, as the buyer reads it on the button that
    #: sends them to the vendor's page.
    name: ClassVar[str]

    #: One line on what paying here means: the money it takes and how.
    blurb: ClassVar[str]

    #: ISO-4217 code the buyer's card is actually charged in: what
    #: reaches the statement, not what the price is quoted in.
    charge_currency: ClassVar[str]

    #: The smallest top-up this provider takes, in credits.
    min_credits: ClassVar[int]

    @classmethod
    @abstractmethod
    def is_configured(cls) -> bool:
        """Whether this provider has the credentials to take money. Read
        at request time; a classmethod so asking never builds one."""

    @classmethod
    def switched_on(cls, capability: type) -> bool:
        """Whether a capability this provider inherits is on in this
        deployment. Everything is, unless a provider ships one behind a
        setting."""
        return True

    @abstractmethod
    def verify_webhook(self, payload: bytes, headers: dict) -> dict:
        """The webhook body, or `SignatureError` if it isn't genuine."""

    @abstractmethod
    def event_ref(self, raw_event: dict) -> EventRef:
        """The event's idempotency key and type, before it is parsed."""

    @abstractmethod
    def parse_event(self, raw_event: dict) -> NormalizedEvent:
        """The event in the dispatcher's terms; `kind='unknown'` for
        anything this provider can't stand behind."""

    def unknown_event(self, ref: EventRef, raw_event: dict) -> NormalizedEvent:
        """An event the dispatcher will log and drop."""
        return NormalizedEvent(
            provider=self.slug,
            external_event_id=ref.id,
            event_type=ref.type,
            kind='unknown',
            subject_ref=None,
            payload=raw_event,
        )
