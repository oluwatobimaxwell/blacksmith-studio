"""Enums for the billing app.

Pinned in `ENUM_NAME_OVERRIDES` (in `config/settings/base.py`) so the
generated TS client keeps stable names even if these classes move.
"""

from django.db import models


class SubscriptionStatus(models.TextChoices):
    TRIALING = 'trialing', 'Trialing'
    ACTIVE = 'active', 'Active'
    PAST_DUE = 'past_due', 'Past due'
    CANCELED = 'canceled', 'Canceled'
    UNPAID = 'unpaid', 'Unpaid'
    INCOMPLETE = 'incomplete', 'Incomplete'
    #: A trial that ended without a plan: work stays readable, nothing new
    #: can be made, the AI team pauses. Choosing a plan ends it.
    EXPIRED = 'expired', 'Expired'


class PayWhen(models.TextChoices):
    """When the buyer pays for more on their subscription."""

    #: Charged today, pro rata; applies once paid.
    NOW = 'now', 'Now'
    #: Added to the next invoice; what it brings starts once that is paid.
    NEXT_PAYMENT = 'next_payment', 'With the next payment'


class PaymentProvider(models.TextChoices):
    STRIPE = 'stripe', 'Stripe'
    PAYSTACK = 'paystack', 'Paystack'
    FLUTTERWAVE = 'flutterwave', 'Flutterwave'
    MANUAL = 'manual', 'Manual (bank transfer / cheque)'


class UsageMetric(models.TextChoices):
    PROJECTS = 'projects', 'Projects'
    AI_CREDITS = 'ai_credits', 'AI credits'
    ENROLLMENTS = 'enrollments', 'Enrollments'
    #: Seats on a plan, by the kind of workspace.
    LEARNERS = 'learners', 'Learners'
    DEVELOPERS = 'developers', 'Developers'
    TRIALS = 'trials', 'Trials started'


class PeriodKind(models.TextChoices):
    DAY = 'day', 'Day'
    MONTH = 'month', 'Month'
    LIFETIME = 'lifetime', 'Lifetime'


class BudgetScope(models.TextChoices):
    ORG = 'org', 'Whole workspace'
    ALL_MEMBERS = 'all_members', 'All members'      # per-member default
    MEMBER = 'member', 'A member'                    # overrides all_members
    ALL_PROJECTS = 'all_projects', 'All projects'    # per-project default
    PROJECT = 'project', 'A project'                 # overrides all_projects


class PaymentProviderEventStatus(models.TextChoices):
    RECEIVED = 'received', 'Received'
    PROCESSED = 'processed', 'Processed'
    FAILED = 'failed', 'Failed'


class CreditPurchaseStatus(models.TextChoices):
    PENDING = 'pending', 'Pending'
    SUCCEEDED = 'succeeded', 'Succeeded'
    #: The provider sent the money back, and the webhook told us.
    REFUNDED = 'refunded', 'Refunded'
    #: We undid the sale ourselves — a manual row recorded in error, a
    #: transfer that bounced, credits given back out-of-band. Separate
    #: from `REFUNDED` because both drop out of revenue and only one of
    #: them means the customer has their money: a finance table that
    #: cannot tell a corrected mistake from a real refund is one
    #: somebody has to reconstruct from the audit log.
    REVERSED = 'reversed', 'Reversed'


class CreditTransactionKind(models.TextChoices):
    """Where a wallet mutation came from. `delta` carries the sign
    (negative = debit); `kind` carries the source so a statement can
    group and label rows without inspecting the amount."""

    AI_CHARGE = 'ai_charge', 'AI usage'        # delta < 0
    PURCHASE = 'purchase', 'Purchase'          # delta > 0
    ADJUSTMENT = 'adjustment', 'Adjustment'    # signed (grant / revoke)


class InvoiceStatus(models.TextChoices):
    DRAFT = 'draft', 'Draft'
    OPEN = 'open', 'Open'
    PAID = 'paid', 'Paid'
    VOID = 'void', 'Void'
    UNCOLLECTIBLE = 'uncollectible', 'Uncollectible'


class PriceInterval(models.TextChoices):
    MONTH = 'month', 'Monthly'
    # The monthly price when billed yearly, as the catalog has always meant it.
    YEAR = 'year', 'Yearly'


class PriceKind(models.TextChoices):
    PLAN = 'plan', 'The plan'
    #: One more seat than the plan includes: a learner, a developer, or a trial.
    EXTRA_SEAT = 'extra_seat', 'An extra seat'


class Currency(models.TextChoices):
    USD = 'usd', 'US dollar'
    NGN = 'ngn', 'Nigerian naira'
