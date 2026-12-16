"""`ExtraSeats`: seats a workspace adds to its subscription beyond its plan's.

A school adds learners; a team pays only with credits and has none to add.
They can join at once; their credits start once a payment covers them,
which the buyer makes now, pro rata, or with the next invoice. Fewer apply
now with no refund. A hiring workspace buys `ExtraTrials` instead. Either
can be chosen with a plan, which `check_for_plan` vets.
"""

from __future__ import annotations

from apps.billing.defaults import ONE_OFF_SEAT_KINDS
from apps.billing.enums import PayWhen
from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.providers import SeatBilling
from apps.billing.providers.base import ProrationPreview, SubscriptionChange
from apps.billing.services.seats.seat_sale import SeatSale
from apps.billing.services.seats.seat_usage import SeatUsage
from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['ExtraSeats']

MAX_EXTRA_SEATS = 500
MAX_EXTRA_TRIALS = 100


class ExtraSeats:
    def preview(self, organization, quantity: int) -> ProrationPreview:
        """What `quantity` extra learners or developers would charge today,
        and the payment after."""
        subject = self._subject_for_seats(organization, quantity)
        return SeatBilling.for_subscription(subject.subscription).preview_extra_seats(
            subject=subject, quantity=quantity,
        )

    def set(self, organization, quantity: int, pay_when: str = PayWhen.NEXT_PAYMENT) -> SubscriptionChange:
        """Put the subscription on `quantity` extra learners or developers,
        more of them paid for as `pay_when` says. Paid now, they wait on
        that payment, seats and all; with the next payment, the seats are
        usable at once and their credits wait."""
        subject = self._subject_for_seats(organization, quantity)
        sub = subject.subscription
        change = SeatBilling.for_subscription(sub).set_extra_seats(
            subject=subject, quantity=quantity, pay_when=pay_when,
        )
        if change.applied:
            sub.set_extra_seats(quantity, paid=pay_when == PayWhen.NOW)
            sub.save(update_fields=['extra_seats', 'paid_extra_seats', 'updated_at'])
        return change

    @staticmethod
    def is_one_off(organization) -> bool:
        """Whether the workspace's extra seats are trials bought for the
        month, rather than seats on the subscription."""
        return organization.kind in ONE_OFF_SEAT_KINDS

    def checkout_terms(self, organization, plan, quantity: int) -> dict:
        """How `quantity` extra seats ride along a checkout for `plan`:
        on the subscription, or as trials paid once with the first payment."""
        self.check_for_plan(organization, plan, quantity)
        if self.is_one_off(organization):
            return {
                'extra_seats': 0, 'extra_trials': quantity,
                'extra_trials_usd_cents': quantity * plan.extra_seat_price_usd_cents,
            }
        return {'extra_seats': quantity, 'extra_trials': 0, 'extra_trials_usd_cents': 0}

    def check_for_plan(self, organization, plan, quantity: int) -> None:
        """Refuse `quantity` extra seats, or trials, chosen with `plan`
        when the plan sells none, it is too many, or it leaves people in
        the workspace without a seat."""
        if quantity == 0:
            return
        if not plan.sells_extra_seats:
            raise ExtraSeatsRefused(f"{plan.name} doesn't sell extra seats.")
        one_off = self.is_one_off(organization)
        if quantity > (MAX_EXTRA_TRIALS if one_off else MAX_EXTRA_SEATS):
            raise ExtraSeatsRefused('That is more than we can add at once. Get in touch for a custom plan.')
        if not one_off:
            self.refuse_below_seats_in_use(organization, plan, quantity)

    def _subject_for_seats(self, organization, quantity: int) -> BillingSubject:
        sale = SeatSale.open_to(organization)
        if self.is_one_off(organization):
            raise ExtraSeatsRefused('Extra trials are bought for the month, not added to the plan.')
        self.refuse_below_seats_in_use(organization, sale.plan, quantity)
        return sale.subject

    @staticmethod
    def refuse_below_seats_in_use(organization, plan, quantity: int) -> None:
        in_use = max(0, SeatUsage().taken(organization) - plan.included_seats)
        if quantity < in_use:
            raise ExtraSeatsRefused(
                f'{in_use} of your extra seats are in use. Remove people first, then lower the number.'
            )
