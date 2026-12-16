from __future__ import annotations

from abc import abstractmethod
from typing import TYPE_CHECKING, ClassVar

from apps.billing.providers.capabilities.capability import Capability

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject
    from apps.billing.providers.base import ProrationPreview, SubscriptionChange

__all__ = ['SubscriptionBilling']


class SubscriptionBilling(Capability):
    """Recurring plans: start, change, cancel, seats, and the vendor's
    billing portal. The subscription's state comes back by webhook and
    `SubscriptionSyncService` writes it; nothing here does."""

    LABEL = 'subscriptions'

    #: Whether the vendor sends an event whenever the subscription
    #: changes. One that doesn't, such as on a renewal, is read again
    #: when a payment lands and when a cancelled one reaches its end.
    PUSHES_SUBSCRIPTION_CHANGES: ClassVar[bool] = True

    #: Whether a subscription can end before its paid time runs out.
    CANCELS_NOW: ClassVar[bool] = True

    def subscription_from_checkout(self, session: dict) -> dict | None:
        """The vendor subscription a paid checkout started, in the shape
        `retrieve_subscription` returns. The checkout made it here; a
        vendor that only takes the first payment starts it now."""
        sub_id = session.get('subscription')
        return self.retrieve_subscription(sub_id) if sub_id else None

    @abstractmethod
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
        """A URL to the vendor's checkout for the plan, with `extra_seats`
        on the subscription beside it, or `extra_trials` paid once with the
        first payment for `extra_trials_usd_cents`."""

    @abstractmethod
    def cancel_subscription(self, *, subject: 'BillingSubject', at_period_end: bool) -> None:
        """No-op when the subject has no vendor subscription."""

    @abstractmethod
    def retrieve_subscription(self, subscription_id: str) -> dict:
        """The vendor's own record of the subscription."""

    @abstractmethod
    def update_customer_email(self, customer_id: str, email: str) -> None:
        """Keep the vendor's billing email in step with ours."""

    @abstractmethod
    def create_portal_session(self, *, subject: 'BillingSubject', return_url: str) -> str:
        """A URL to the vendor's billing portal."""

    @abstractmethod
    def preview_subscription_change(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> 'ProrationPreview':
        """What changing plans now would charge today, and the payment
        after, with `extra_seats` on the new plan (None keeps the count).
        Raises `NoProviderSubscription` without a vendor subscription."""

    @abstractmethod
    def move_to_price(self, *, subject: 'BillingSubject', price_id: str) -> None:
        """Put the vendor subscription on another price of the same plan
        from its next invoice, with no proration: how a price change
        reaches an existing subscriber. No-op without a vendor
        subscription."""

    @abstractmethod
    def apply_subscription_change(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> 'SubscriptionChange':
        """Move the vendor subscription to the plan now, with `extra_seats`
        on it (None keeps the count). Only for a change with nothing to pay
        today: a cheaper one applies with no refund."""

    @abstractmethod
    def create_plan_change_session(
        self, *, subject: 'BillingSubject', plan_slug: str, interval: str, extra_seats: int | None,
        amount_usd_cents: int, success_url: str,
    ) -> str:
        """A URL to the vendor's checkout for `amount_usd_cents`, what moving
        to the plan costs today. The buyer sees and approves it there; the
        change is made once it is paid, by `subscription_from_checkout`."""
