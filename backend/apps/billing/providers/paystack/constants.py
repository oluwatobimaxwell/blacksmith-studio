"""What Paystack calls things, and the prefixes on references we mint."""

from __future__ import annotations

from apps.billing.enums import PriceInterval
from apps.billing.providers.checkout_kind import CheckoutKind

CURRENCY = 'NGN'

#: What the app's landing page is told when we cannot know the outcome.
#: See `pending_return_url`.
PENDING_TAG = 'pending'

#: Every attempt carries a unique reference; one prefix per purpose, so a
#: support query or a ledger sweep can tell them apart.
SUBSCRIPTION_REFERENCE_PREFIX = 'blk-sub-'
CHANGE_REFERENCE_PREFIX = 'blk-chg-'
TRIALS_REFERENCE_PREFIX = 'blk-tr-'

#: Our price intervals, as Paystack spells them on a plan.
VENDOR_INTERVALS = {PriceInterval.MONTH: 'monthly', PriceInterval.YEAR: 'annually'}

#: A paid checkout of these kinds starts (or replaces) a subscription.
STARTS_SUBSCRIPTION = frozenset({CheckoutKind.SUBSCRIPTION, CheckoutKind.PLAN_CHANGE})
