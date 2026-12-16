"""`CreditEconomics` — what credits are worth to a buyer and cost us."""

from __future__ import annotations

from utils.pricing import GROK_VOICE_COGS_USD_PER_MINUTE, OPENAI_VOICE_COGS_USD_PER_MINUTE

from apps.billing.plans.credit_costs import CREDIT_COSTS, CreditAction
from apps.billing.plans.topup import TOPUP

__all__ = ['CreditEconomics']


class CreditEconomics:
    """Credits at the top-up price, and the gross margin a price keeps if
    every credit it brings is spent on the dearest thing we serve: a voice
    minute, at the dearest provider's cost.

    The floor is 45%. It was 60% until voice went from 80 to 30 credits a
    minute: cheaper voice buys more costly minutes per credit, so the floor
    moved with it. Raise the voice rate or give fewer credits if a plan
    breaks it; lower the floor only as a decision about the business."""

    FLOOR_MARGIN = 0.45
    #: The dearest voice minute we could be serving. `max` so a dearer
    #: provider added later tightens the floor on its own.
    VOICE_USD_PER_MINUTE = max(GROK_VOICE_COGS_USD_PER_MINUTE, OPENAI_VOICE_COGS_USD_PER_MINUTE)

    @staticmethod
    def full_price_cents(credits: int) -> float:
        """What `credits` cost as a top-up, with no discount."""
        return credits * TOPUP.credit_price_usd_micros / 10_000

    @classmethod
    def worst_case_cost_cents(cls, credits: int) -> float:
        minutes = credits / CREDIT_COSTS[CreditAction.VOICE_PER_MINUTE]
        return minutes * cls.VOICE_USD_PER_MINUTE * 100

    @classmethod
    def floor_margin(cls, price_cents: float, credits: int) -> float:
        return (price_cents - cls.worst_case_cost_cents(credits)) / price_cents
