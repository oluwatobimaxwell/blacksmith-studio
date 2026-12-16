"""Topup pricing — one standard rate, less the buyer's plan discount.

Topup credits are the convenience-purchase pool users dip into when
they exhaust their monthly bundle. Every top-up starts from the one
rate here; a plan's `topup_discount_percent` takes its share off.
These functions are the arithmetic, given the discount;
`TopupQuoteService` reads the discount off the buyer's plan.

Rate is anchored at **~12.5% above the most expensive bundle rate**
(currently Lite at $0.00444/credit — 1,800 credits for $8). Enough premium that the bundle
stays the better deal — preserving the subscription incentive —
but narrow enough that users in mid-month overflow actually pull
the trigger instead of waiting for the cycle to reset.

A plan's discount may not take its top-up rate below the plan's own
price per included credit: the plan editor refuses one that would, so
the bundle stays the better deal on every plan.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from utils.money import Money
from utils.pricing import CREDIT_PRICE_USD_MICROS



@dataclass(frozen=True)
class TopupPricing:
    """The standard topup rate — see module docstring."""

    credit_price_usd_micros: int
    min_purchase_usd_cents: int


TOPUP = TopupPricing(
    credit_price_usd_micros=CREDIT_PRICE_USD_MICROS,   # $0.005/credit
    min_purchase_usd_cents=500,        # $5 minimum → clean 1,000-credit floor
)


def credit_price_usd_micros(discount_percent: int = 0) -> int:
    """One credit's price after the discount, in USD micros. Rounded up,
    so a fractional micro is never given away."""
    return math.ceil(TOPUP.credit_price_usd_micros * (100 - discount_percent) / 100)


#: No plan takes more than this off top-ups: a plan's real discount is the
#: credits it includes, and top-ups stay close to the standard rate.
TOPUP_DISCOUNT_CEILING_PERCENT = 10


def max_topup_discount_percent(price_usd_cents: int, monthly_credits: int) -> int:
    """The largest discount a plan may take off top-ups: the ceiling, and
    never so much that a top-up costs less than the plan's own included
    credits, so the bundle stays the better deal."""
    if monthly_credits <= 0 or price_usd_cents <= 0:
        return TOPUP_DISCOUNT_CEILING_PERCENT
    # In whole numbers: the standard rate and the bundle's, both scaled by
    # the credit count, so no float rounds a 20% cap down to 19.
    standard = TOPUP.credit_price_usd_micros * monthly_credits
    bundle = price_usd_cents * 10_000
    return max(0, min(TOPUP_DISCOUNT_CEILING_PERCENT, (standard - bundle) * 100 // standard))


def topup_price_usd_cents(credits: int, discount_percent: int = 0) -> int:
    """What `credits` costs, in whole USD cents.

    Every payment provider needs this and none of them may compute it
    themselves — two providers rounding a sub-cent rate their own way
    is two different prices for the same basket. Rounded **up** so a
    fractional cent is never given away, and floored at 1 because no
    provider accepts a zero-value charge.
    """
    if credits <= 0:
        return 0
    return max(1, math.ceil(credits * credit_price_usd_micros(discount_percent) / 10_000))


def topup_price_minor(credits: int, currency: str, discount_percent: int = 0) -> int:
    """What `credits` costs in `currency`'s minor units, for a provider
    charging in it.

    Priced from USD micros rather than from the rounded USD cents, so the
    sub-cent per-credit rate is rounded once, not into cents and again
    into the other currency.
    """
    return Money.convert_usd_micros(credits * credit_price_usd_micros(discount_percent), currency)


def topup_credits_for_usd_cents(cents: int) -> int:
    """How many credits `cents` buys — the inverse of the above.

    For the floors. A provider's minimum is a sum of money — what a
    card fee leaves worth collecting, what the vendor will process —
    and the credit count is a consequence of the rate. Writing the
    count instead makes it silently wrong the day the rate moves: a
    floor of 1,000 credits means $5 today and $10 at twice the price,
    while the $5 the pricing page quotes stays put.
    """
    if cents <= 0:
        return 0
    return math.ceil(cents * 10_000 / TOPUP.credit_price_usd_micros)
