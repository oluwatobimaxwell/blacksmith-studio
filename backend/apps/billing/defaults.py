"""Starter billing config seeded for every new workspace at provisioning
(`SubscriptionProvisioner.ensure_subscription_shell` → `BillingDefaults
Service`), personal and team alike. These are sensible starting points,
not policy — owners / billing managers adjust the threshold and budgets
in the billing UI afterward.

The per-entity caps are deliberately generous (well above the
welcome grant), so they never block a fresh workspace; they exist so the
budgets surface is populated and governance has a baseline. A solo owner
who needs to spend past the per-member default just raises it.
"""

from __future__ import annotations

from apps.organizations.enums import OrganizationKind

from apps.billing.enums import BudgetScope, PeriodKind, UsageMetric

#: Kinds whose extra seat is bought once, for the month it's bought in,
#: rather than added to the subscription: a trial is used up.
ONE_OFF_SEAT_KINDS: frozenset[str] = frozenset({OrganizationKind.HIRING})

#: Kinds whose new workspace starts on a free trial. Every other kind
#: starts on its free plan, if it has one, or with no plan until it buys one.
TRIAL_KINDS: frozenset[str] = frozenset({OrganizationKind.PERSONAL, OrganizationKind.SCHOOL})

#: Kinds with a free plan, by the plan's slug: a new workspace with no trial
#: starts on it, and a trial or a paid plan that ends comes back to it.
FREE_PLAN_SLUGS: dict[str, str] = {OrganizationKind.PERSONAL: 'personal_free', OrganizationKind.HIRING: 'hiring_free'}

#: What a seat is counted as, by the kind of workspace: the metric a full
#: plan's refusal names. A team pays only with credits and has no seats.
SEAT_METRICS: dict[str, str] = {
    OrganizationKind.SCHOOL: UsageMetric.LEARNERS,
    OrganizationKind.HIRING: UsageMetric.TRIALS,
}

# Warn owners / billing managers once the purchased wallet drops below
# this many credits. Non-blocking — just the alert + banner.
SEEDED_LOW_BALANCE_THRESHOLD = 500

# Per-entity caps as a starting governance template. Each member gets a
# daily ceiling that paces spend so a fresh workspace can't torch its
# welcome grant in one sitting; monthly ceilings bound sustained (paid)
# usage. (scope, period_kind, limit).
SEEDED_BUDGETS: tuple[tuple[str, str, int], ...] = (
    (BudgetScope.ALL_MEMBERS, PeriodKind.DAY, 200),
    (BudgetScope.ALL_MEMBERS, PeriodKind.MONTH, 5_000),
    (BudgetScope.ALL_PROJECTS, PeriodKind.MONTH, 10_000),
)


def seeded_budgets_for(kind: str) -> tuple[tuple[str, str, int], ...]:
    """The starting budgets for a workspace of this kind. Where a seat
    has its own credits, each member's month is that many. A trial runs
    hot for a few days, so a hiring workspace has no daily pace."""
    from apps.billing.plans.catalogue import SEAT_PRICING

    pricing = SEAT_PRICING.get(kind)
    if pricing is None:
        return SEEDED_BUDGETS
    seat = pricing.credits_per_seat
    return tuple(
        (scope, period, seat if (scope, period) == (BudgetScope.ALL_MEMBERS, PeriodKind.MONTH) else limit)
        for scope, period, limit in SEEDED_BUDGETS
        if not (kind == OrganizationKind.HIRING and period == PeriodKind.DAY)
    )
