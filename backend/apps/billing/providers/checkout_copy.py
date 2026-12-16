from __future__ import annotations

from apps.billing.plans import get_plan

__all__ = ['CheckoutCopy']


class CheckoutCopy:
    """How a purchase is named on the vendor's checkout page and on the
    invoice it leaves, the same whichever vendor takes it."""

    @staticmethod
    def credits(credits: int) -> str:
        return f'{credits:,} AI credits'

    @staticmethod
    def extra_trials(quantity: int) -> str:
        return f"{quantity} extra trial{'s' if quantity != 1 else ''}"

    @staticmethod
    def plan_change(plan_slug: str) -> str:
        return f'{get_plan(plan_slug).name} for the rest of this period'

    @staticmethod
    def first_payment(plan_slug: str) -> str:
        return f'{get_plan(plan_slug).name}, first payment'
