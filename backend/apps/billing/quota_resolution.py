"""How a caller gets unblocked when billing stops them, and whether
they are the one who can do it.

A 402 that only states the limit leaves the reader guessing at both —
which lever moves, and whether it is theirs to pull. So the payload
carries the answer: the action that would fix it, whether this caller
may take it, and when they may not, who to ask.

The wording also has to match the billing model actually in use. In
credit mode there is no plan to upgrade and no plan to name; saying
"on your max plan" describes a system the reader isn't on.

Quotas are the elaborate case, not the only one: this module owns the
prose for every member of `BILLING_REFUSALS`, so a surface needing the
past-due or trial-ended sentence finds it here rather than writing a
second one. `describe_refusal` is the entry point for all of them.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

from apps.billing.enums import PeriodKind
from apps.billing.exceptions import QuotaExceeded, WorkspaceExpired, WriteBlockedPastDue
from apps.billing.mode import is_credit_mode_for
from apps.billing.services.budgets.budget_metrics import (
    MEMBER_BUDGET_METRIC,
    ORG_BUDGET_METRIC,
    PROJECT_BUDGET_METRIC,
)

if TYPE_CHECKING:
    from apps.users.models import CustomUser

    from apps.billing.exceptions import QuotaCheckResult

#: What the reader would do about it. The client maps these to a
#: destination; the server stays out of routing.
EDIT_BUDGET = 'edit_budget'
TOP_UP = 'top_up'
UPGRADE_PLAN = 'upgrade_plan'
NONE = 'none'

#: Metric → (who ran out, whose budget it is). Credit budgets are a cap
#: someone chose, so the sentence names the scope that owns them and
#: gets the possessive right — "your budget" for your own, "its" for a
#: project's.
_BUDGET_SUBJECTS: dict[str, tuple[str, str]] = {
    PROJECT_BUDGET_METRIC: ('This project has', 'its'),
    MEMBER_BUDGET_METRIC: ("You've", 'your'),
    ORG_BUDGET_METRIC: ('This workspace has', 'its'),
}

#: How the cadence reads in a sentence, and when it frees up. "This
#: period" tells nobody whether waiting means tonight or three weeks.
_PERIOD_WORDS: dict[str, tuple[str, str]] = {
    PeriodKind.DAY: ('daily', 'It resets tomorrow.'),
    PeriodKind.MONTH: ('monthly', 'It resets on the 1st.'),
    PeriodKind.LIFETIME: ('', "This budget doesn't reset."),
}

_CANNOT_EDIT = (
    'Ask an owner, admin, or billing manager to raise it.'
)

#: Said by the 402 body, and by any agent that couldn't run because of it,
#: when a trial ended without a plan.
TRIAL_ENDED_DETAIL = (
    'Your trial has ended. Your work is safe and still readable; '
    'pick a plan to keep building.'
)

#: Said by the 402 body and by any agent that couldn't run because of it.
PLAN_NEEDED_DETAIL = 'This workspace has no plan yet. Choose one to start building.'

PAST_DUE_DETAIL = (
    'Your subscription is past due. Update your payment method to '
    'continue creating.'
)


@dataclass(frozen=True)
class QuotaResolution:
    action: str
    allowed: bool
    #: Who to ask, when the reader can't act. Empty when they can.
    reason: str = ''

    def to_dict(self) -> dict[str, bool | str]:
        return {
            'action': self.action,
            'allowed': self.allowed,
            'reason': self.reason,
        }


def is_budget_metric(metric: str) -> bool:
    return metric in _BUDGET_SUBJECTS


def describe_quota(result: 'QuotaCheckResult') -> str:
    """The sentence the reader sees.

    Says what ran out, whose cap it was, and when it frees up — the
    three things someone needs to decide between waiting and acting.
    Names the resource rather than the enum behind it, and mentions a
    plan only when plans are what govern the account.
    """
    if is_budget_metric(result.metric):
        return _describe_budget(result)

    metric = _humanise(result.metric)
    if is_credit_mode_for(result.organization):
        if result.limit is None:
            return f"You've run out of {metric}."
        if result.limit == 0:
            return f"This workspace doesn't have any {metric}."
        return f"You've used all {result.limit:,} {metric}."
    # Named as the pricing page names it. A limit of nought is a plan
    # without the thing, and "used all 0" reads as a bug.
    plan = _plan_name(result.plan_slug)
    if result.limit is None:
        return f"You've reached the {metric} limit on the {plan} plan."
    if result.limit == 0:
        return f"The {plan} plan doesn't include any {metric}."
    return f"You've used all {result.limit:,} {metric} on the {plan} plan."


def describe_quota_for_member(result: 'QuotaCheckResult', organization) -> str:
    """The sentence for someone who can't change the limit: a learner
    or applicant in a workspace someone else pays for. It names the
    workspace whose limit it is and who can do something about it."""
    if is_budget_metric(result.metric):
        return f'{describe_quota(result)} {_CANNOT_EDIT}'
    metric = _humanise(result.metric)
    if is_credit_mode_for(organization):
        return (
            f'{organization.name} has run out of {metric}. '
            f'Ask an owner, admin or billing manager of {organization.name} to top up its credits.'
        )
    if result.limit:
        opening = f'{organization.name} has reached its limit of {result.limit:,} {metric}.'
    else:
        opening = f"{organization.name} can't add more {metric} right now."
    return f'{opening} Ask an owner or admin of {organization.name} to make room or change its plan.'


def _describe_budget(result: 'QuotaCheckResult') -> str:
    subject, possessive = _BUDGET_SUBJECTS[result.metric]
    cadence, reset = _PERIOD_WORDS.get(result.period_kind, ('', ''))
    budget = f'{possessive} {cadence} budget' if cadence else f'{possessive} budget'
    if result.limit is None:
        opening = f'{subject} no credits left in {budget}.'
    else:
        opening = f'{subject} used all {result.limit:,} credits in {budget}.'
    return f'{opening} {reset}'.strip()


def describe_refusal(exc: Exception, *, feature: str = '') -> str:
    """The sentence for any billing refusal, not only a quota.

    A 402 body is not the only place a refusal has to be explained in
    prose — a background agent that couldn't run owes the user the same
    sentence, and it should be the same sentence. `BILLING_REFUSALS` is
    the set this answers for.

    `feature` names what was refused, as it reads mid-sentence ("live
    previews"), so an ended trial or an overdue payment says which thing
    it stops.
    """
    if isinstance(exc, QuotaExceeded):
        return describe_quota(exc.result)
    if isinstance(exc, WriteBlockedPastDue):
        if feature:
            return (
                f"Your payment is overdue, so {feature} aren't available. "
                'Update your payment method to use it again.'
            )
        return PAST_DUE_DETAIL
    if isinstance(exc, WorkspaceExpired) and exc.code == 'plan_needed':
        if feature:
            return f"This workspace has no plan yet, so {feature} aren't available. Choose a plan to use them."
        return PLAN_NEEDED_DETAIL
    if isinstance(exc, WorkspaceExpired):
        if feature:
            return (
                f"Your trial has ended, so {feature} aren't available. "
                'Pick a plan to use it again.'
            )
        return TRIAL_ENDED_DETAIL
    return 'Billing stopped this from running.'


def _plan_name(slug: str) -> str:
    from apps.billing.plans import PlanCatalog

    plan = PlanCatalog.all().get(slug)
    return plan.name if plan else slug


def _humanise(metric: str) -> str:
    """`ai_credits` → `credits`, `project_budget` → `project budget`.
    The `ai_` prefix is ours, not the reader's."""
    words = metric.replace('_', ' ')
    return words[3:] if words.startswith('ai ') else words


def quota_402_payload(
    result: 'QuotaCheckResult', *, user: 'CustomUser | None' = None,
) -> dict:
    """The body every `quota_exceeded` 402 returns.

    One builder because a second copy is how a surface ends up sending
    the developer's string as the user's sentence — which is exactly
    what the enrollment path did before this existed.
    """
    organization = getattr(result, 'organization', None)
    resolution = resolve_quota(result, user=user, organization=organization)
    return {
        'code': QuotaExceeded.code,
        # The person who can't change the limit gets the sentence from
        # their side: whose limit it is and who can move it, rather
        # than the plan's numbers addressed to whoever pays.
        'detail': (
            describe_quota(result)
            if resolution.allowed or organization is None
            else describe_quota_for_member(result, organization)
        ),
        'metric': result.metric,
        'current': result.current,
        'limit': result.limit,
        'plan_slug': result.plan_slug,
        'suggested_plan_slug': result.suggested_plan_slug,
        'has_topup_option': result.has_topup_option,
        # What would fix it, and whether this caller may do it. A limit
        # stated without a lever leaves the reader stuck.
        'resolution': resolution.to_dict(),
    }


def resolve_quota(
    result: 'QuotaCheckResult', *, user: 'CustomUser | None', organization,
) -> QuotaResolution:
    """The lever that moves this limit, and whether `user` may pull it.

    Budgets and top-ups are billing acts, so they resolve through
    `can_manage_billing` rather than a second role list — the roster
    that governs the billing surface should govern the shortcut into
    it too.
    """
    action = quota_action(result)
    if action == NONE:
        return QuotaResolution(action=NONE, allowed=False)
    if action == UPGRADE_PLAN and organization is None:
        # Plan changes are self-serve for whoever is being billed.
        return QuotaResolution(action=action, allowed=True)
    if _may_manage_billing(user=user, organization=organization):
        return QuotaResolution(action=action, allowed=True)
    return QuotaResolution(action=action, allowed=False, reason=_CANNOT_EDIT)


def quota_action(result: 'QuotaCheckResult') -> str:
    """The lever that moves this limit, whoever is asking."""
    if is_budget_metric(result.metric):
        return EDIT_BUDGET
    if result.has_topup_option:
        return TOP_UP
    if is_credit_mode_for(result.organization):
        # No plan to move to; the wallet is the only lever.
        return TOP_UP
    return UPGRADE_PLAN if result.suggested_plan_slug else NONE


def _may_manage_billing(*, user: 'CustomUser | None', organization) -> bool:
    if user is None or organization is None:
        return False
    from utils.capabilities import Capabilities

    return Capabilities.for_user(user).allows(
        'can_manage_billing', organization=organization,
    )
