"""`TopupQuoteService` — what a top-up costs the workspace buying it.

The standard rate less the workspace's plan discount. Every surface that
names a top-up price, and every provider that charges one, asks here, so
the discount can't apply in one place and be missed in another.
"""

from __future__ import annotations

from apps.billing.plans import UnknownPlanSlug, credit_price_usd_micros, topup_price_minor, topup_price_usd_cents
from apps.billing.services.plans.plan_service import PlanService
from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['TopupQuoteService']


class TopupQuoteService:
    def discount_percent(self, subject: BillingSubject | None) -> int:
        """The plan's top-up discount; none for a workspace without a plan,
        one whose subscription has lapsed, or when no workspace is named."""
        if subject is None or not subject.has_subscription or not subject.subscription.gives_plan_benefits:
            return 0
        try:
            return PlanService().get_plan_for(subject).topup_discount_percent
        except UnknownPlanSlug:
            return 0

    def discount_plan_name(self, subject: BillingSubject | None) -> str:
        """The plan giving the discount, to say so beside the price;
        empty when there's no discount."""
        if not self.discount_percent(subject):
            return ''
        return PlanService().get_plan_for(subject).name

    def credit_price_usd_micros(self, subject: BillingSubject | None) -> int:
        return credit_price_usd_micros(self.discount_percent(subject))

    def usd_cents(self, subject: BillingSubject, credits: int) -> int:
        return topup_price_usd_cents(credits, self.discount_percent(subject))

    def minor_in(self, subject: BillingSubject, credits: int, currency: str) -> int:
        """The price in `currency`'s minor units, for a provider charging in it."""
        return topup_price_minor(credits, currency, self.discount_percent(subject))
