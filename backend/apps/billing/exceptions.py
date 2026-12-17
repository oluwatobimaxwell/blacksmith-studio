"""Domain exceptions for the billing app.

Translated to HTTP 402 by `utils.exceptions.custom_exception_handler`
with the structured payload the FE callout reads. Raised from
`QuotaService` and the entitlement services; viewsets don't catch
them.
"""

from __future__ import annotations

from dataclasses import dataclass

from utils.refusal import Refusal


@dataclass
class QuotaCheckResult:
    """Result of a quota check. Returned by `QuotaService.check`;
    raised as the payload of `QuotaExceeded` when `allowed=False`."""
    allowed: bool
    metric: str
    current: int
    limit: int | None       # None = unlimited
    plan_slug: str
    suggested_plan_slug: str | None = None
    # True only when AI credits are the exhausted resource — surfaces
    # the "Buy credits" CTA alongside "Upgrade plan" on the FE.
    has_topup_option: bool = False
    # The org the limit belongs to. Carried so the 402 can say whether
    # *this* caller may raise it — the answer is a billing-role
    # question, and only the org knows the roster.
    organization: object | None = None
    # `PeriodKind` for a budget, so the message can say when the cap
    # frees up. Waiting is often the answer, and "this period" doesn't
    # tell anyone whether that means tonight or next month.
    period_kind: str = ''


class QuotaExceeded(Exception):
    """Raised when a `QuotaService.consume` would push usage past the
    plan limit. Carries the `QuotaCheckResult` so the exception handler
    can render the full 402 payload."""

    #: The 402's `code`, and an agent tool's refusal reason.
    code = 'quota_exceeded'

    def __init__(self, result: QuotaCheckResult):
        self.result = result
        super().__init__(
            f'Quota exceeded: {result.metric} '
            f'({result.current}/{result.limit}) on plan {result.plan_slug}'
        )


class WriteBlockedPastDue(Exception):
    """Raised when a subject's subscription has been `past_due` past
    the grace window. Read paths still work; create paths return 402
    with `code='past_due'` so the FE renders the "update payment
    method" CTA."""

    code = 'past_due'

    def __init__(self, *, plan_slug: str, days_past_due: int):
        self.plan_slug = plan_slug
        self.days_past_due = days_past_due
        super().__init__(
            f'Plan {plan_slug!r} is {days_past_due} days past due; '
            f'writes are blocked until payment is updated.'
        )


class WorkspaceExpired(Exception):
    """The workspace has no plan: its trial ended, or it never had one.
    Reads still work; anything that makes something new, the AI team
    included, returns 402 until a plan is chosen, with `code`
    `trial_ended` or, for a workspace that never trialed or paid,
    `plan_needed`."""

    def __init__(self, *, plan_slug: str, never_had_plan: bool = False):
        self.plan_slug = plan_slug
        self.code = 'plan_needed' if never_had_plan else 'trial_ended'
        super().__init__(f'{plan_slug!r} gives no plan; writes are blocked until a plan is chosen.')


class PlanNotForWorkspace(ValueError):
    """A plan was asked for on a workspace of a kind it isn't for: a
    school plan on someone's personal workspace, say."""

    def __init__(self, *, plan_slug: str, kind: str):
        self.plan_slug = plan_slug
        self.kind = kind
        super().__init__(f'Plan {plan_slug!r} is not offered to {kind} workspaces.')


class FreePlanNotForSale(ValueError):
    """Checkout or a plan change asked for a free plan. A workspace starts
    on its free plan and comes back to it when a paid plan ends; it is never
    bought."""

    def __init__(self, *, plan_slug: str):
        self.plan_slug = plan_slug
        super().__init__(f'Plan {plan_slug!r} is free and is not bought.')


class CreditOnlyWorkspace(ValueError):
    """A plan, extra seats or extra trials asked of a workspace that pays
    only with credits (a team). It has no plan to buy; it tops up instead."""

    code = 'credits_only'
    DETAIL = 'This workspace pays with credits, so it has no plan or seats to buy. Top up its credits instead.'

    def __init__(self, *, kind: str):
        self.kind = kind
        super().__init__(f'A {kind} workspace pays only with credits.')


class NoProviderSubscription(Exception):
    """A plan change asked of a workspace no vendor holds a subscription
    for: a trial, or a plan set without checkout. Checkout is the way in."""

    code = 'needs_checkout'
    DETAIL = 'This workspace has no paid subscription to change yet. Choose the plan to go through checkout.'


class PlanInUse(Exception):
    """A plan subscriptions still point at can't be deleted or have its
    slug changed. Unlist it instead."""

    def __init__(self, slug: str, subscriptions: int):
        self.slug = slug
        self.subscriptions = subscriptions
        super().__init__(f'Plan {slug!r} has {subscriptions} subscription(s); unlist it instead.')


class PriceSyncFailed(Exception):
    """A payment vendor didn't accept a plan price. The message is for
    the staff member who saved it; the vendor's own error is logged."""


class ExtraSeatsRefused(Refusal, ValueError):
    """Seats beyond the plan's can't be bought or changed this way. The
    message is for the person buying."""


class PriceNotPublished(ValueError):
    """Checkout asked for a plan price no vendor has yet. Saving the price
    in the admin console, or `manage.py sync_plan_prices`, publishes it."""


#: Refusals, not failures. Billing was asked and said no — by the
#: wallet, the plan, or an unpaid invoice. Every one of them is a
#: decision about the account rather than something that went wrong, so
#: a caller that retries gets the same answer, and a caller that logs
#: them as errors buries the only thing the user could act on.
BILLING_REFUSALS = (QuotaExceeded, WriteBlockedPastDue, WorkspaceExpired)
