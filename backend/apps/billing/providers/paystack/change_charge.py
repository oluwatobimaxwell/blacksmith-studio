from __future__ import annotations

from datetime import datetime

from apps.billing.providers.paystack.billing_period import BillingPeriod

__all__ = ['ChangeCharge']


class ChangeCharge:
    """What a plan change costs today on Paystack, which cannot prorate.

    The change applies now and the new price starts at the next renewal,
    which keeps its date. If the new plan costs more per day, the
    difference for the days left is charged today; if less, nothing is
    refunded. Measured per day rather than per period, so moving between
    monthly and yearly is priced the same way as any other change.
    """

    #: Below this, in USD cents, the difference isn't worth a card charge.
    MIN_CHARGE_USD_CENTS = 50

    @classmethod
    def usd_cents(
        cls, *, old_cents: int, old_interval: str, new_cents: int, new_interval: str,
        period_end: datetime | None, now: datetime,
    ) -> int:
        if period_end is None or period_end <= now:
            return 0
        old_rate = old_cents / BillingPeriod.seconds(period_end, old_interval)
        new_rate = new_cents / BillingPeriod.seconds(period_end, new_interval)
        charge = round((new_rate - old_rate) * (period_end - now).total_seconds())
        return charge if charge >= cls.MIN_CHARGE_USD_CENTS else 0
