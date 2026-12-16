from __future__ import annotations

from abc import abstractmethod
from typing import TYPE_CHECKING, ClassVar

from apps.billing.providers.capabilities.capability import Capability

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject
    from apps.billing.providers.base import ProrationPreview, SubscriptionChange

__all__ = ['SeatBilling']


class SeatBilling(Capability):
    """Seats beyond a plan's own: more learners or developers on the
    recurring subscription, quoted before they change, and extra trials
    bought one at a time."""

    LABEL = 'extra seats'

    #: Whether more seats can be paid for today, pro rata, rather than
    #: only with the next payment.
    PAYS_SEATS_NOW: ClassVar[bool] = True

    @abstractmethod
    def preview_extra_seats(self, *, subject: 'BillingSubject', quantity: int) -> 'ProrationPreview':
        """What putting the subscription on `quantity` extra seats would
        charge today, and the payment after."""

    @abstractmethod
    def set_extra_seats(self, *, subject: 'BillingSubject', quantity: int, pay_when: str) -> 'SubscriptionChange':
        """Put the vendor subscription on `quantity` extra seats. More are
        paid as `pay_when` says: now, applying once paid, or added to the
        next invoice. Fewer apply now with no refund. Zero takes the extra
        seats off it."""

    @abstractmethod
    def create_extra_trials_session(
        self,
        *,
        subject: 'BillingSubject',
        quantity: int,
        total_usd_cents: int,
        success_url: str,
        cancel_url: str,
    ) -> str:
        """A URL to the vendor's checkout for `quantity` extra trials."""
