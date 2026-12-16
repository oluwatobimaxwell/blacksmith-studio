"""`SeatSale`: a workspace that may buy more seats, and the plan selling them."""

from __future__ import annotations

from dataclasses import dataclass

from apps.billing.exceptions import CreditOnlyWorkspace, ExtraSeatsRefused
from apps.billing.mode import is_credit_kind
from apps.billing.plans import PlanDefinition
from apps.billing.services.seats.seat_usage import SeatUsage
from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['SeatSale']


@dataclass(frozen=True)
class SeatSale:
    subject: BillingSubject
    plan: PlanDefinition

    @classmethod
    def open_to(cls, organization) -> SeatSale:
        """Raises for a workspace that has no seats to buy: one that pays
        only with credits, or isn't on a paid plan selling them."""
        if is_credit_kind(organization.kind):
            raise CreditOnlyWorkspace(kind=organization.kind)
        plan = SeatUsage().plan_for(organization)
        if plan is None or not plan.sells_extra_seats:
            raise ExtraSeatsRefused("Your plan doesn't sell extra seats. Pick a plan that does.")
        subject = BillingSubject(organization=organization)
        if not subject.subscription.provider_subscription_id:
            raise ExtraSeatsRefused('Pick a plan first: extra seats go on a paid subscription.')
        return cls(subject=subject, plan=plan)
