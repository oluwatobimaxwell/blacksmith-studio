"""Personal plans: each a monthly bundle of credits, cheaper than topping up.

Lite is the first paid plan, Plus the one the pricing page leads with,
Max the deepest.
"""

from apps.billing.plans.pricing import BundlePricing, BundleTier

__all__ = ['PERSONAL_PRICING']

PERSONAL_PRICING = BundlePricing(
    kind='personal',
    yearly_discount_percent=15,
    tiers=(
        BundleTier('lite', 'Lite', order=1, price_cents=800, monthly_credits=2_000),
        BundleTier('plus', 'Plus', order=2, price_cents=1_400, monthly_credits=3_600, topup_discount_percent=5, max_live_previews=2),
        BundleTier(
            'max', 'Max', order=3, price_cents=2_900, monthly_credits=7_500, topup_discount_percent=10,
            preview_size='medium', max_live_previews=3,
        ),
    ),
)
