"""What the pricing page says about each plan, beside the plan itself.

Kept apart from the catalogue so it stays structural. A plan's line of
copy lives here; the words about a kind of workspace (what everyone
gets, the questions people ask) live with that kind's plans page on the
frontend. The compare table's values come from the plans, so the table
can never disagree with what a plan ships.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from apps.billing.plans.definitions import PlanDefinition
from apps.billing.plans.plan_catalog import PlanCatalog
from apps.billing.plans.plan_payload import plan_payload


@dataclass(frozen=True)
class PlanMarketing:
    #: One plain sentence: who the plan is for.
    tagline: str
    #: Marked "Most popular".
    highlight: bool = False


@dataclass(frozen=True)
class CompareRow:
    label: str
    values: dict[str, str]


@dataclass(frozen=True)
class CompareSection:
    #: Stable, for a client that adds rows of its own (`seats` takes the
    #: extra-seat price, written in the reader's currency).
    key: str
    title: str
    rows: tuple[CompareRow, ...]


#: Listed plans only.
PLAN_MARKETING: dict[str, PlanMarketing] = {
    'personal_free': PlanMarketing(tagline='For trying the AI team, a little each month.'),
    'lite': PlanMarketing(tagline='For trying things out at your own pace.'),
    'plus': PlanMarketing(tagline='For building a little every week.', highlight=True),
    'max': PlanMarketing(tagline='For building a lot, across several projects.'),
    'team_plus': PlanMarketing(tagline='For a small team building together.'),
    'team_max': PlanMarketing(tagline='For a bigger team that builds a lot.'),
    'school_starter': PlanMarketing(tagline='For a smaller school, or one just getting started.'),
    'school_pro': PlanMarketing(tagline='For a bigger school with many learners.', highlight=True),
    'school_campus': PlanMarketing(tagline='For a big school, at a lower price per learner.'),
    'hiring_free': PlanMarketing(tagline='For posting jobs and reviewing applicants.'),
    'hiring_starter': PlanMarketing(tagline='For a small hiring team.'),
    'hiring_pro': PlanMarketing(tagline='For a busy hiring team with many applicants.', highlight=True),
    'hiring_scale': PlanMarketing(tagline='For high-volume hiring, at a lower price per applicant.'),
}


def pricing_card(plan: PlanDefinition) -> dict[str, Any]:
    """A plan as the pricing page shows it: the plan, and its copy."""
    marketing = PLAN_MARKETING.get(plan.slug)
    return {
        **plan_payload(plan),
        'tagline': marketing.tagline if marketing else '',
        'highlight': marketing.highlight if marketing else False,
    }


def _listed() -> dict[str, PlanDefinition]:
    return {slug: plan for slug, plan in PlanCatalog.all().items() if plan.is_listed}


def _row(listed: dict[str, PlanDefinition], label: str, value_for: Callable[[PlanDefinition], str]) -> CompareRow:
    return CompareRow(label=label, values={slug: value_for(plan) for slug, plan in listed.items()})


def _discount(plan: PlanDefinition) -> str:
    return f'{plan.topup_discount_percent}% off' if plan.topup_discount_percent else 'None'


def _preview_size(plan: PlanDefinition) -> str:
    size = plan.preview_size
    return f'{size.name} ({size.summary})' if size else 'None'


def _preview_runs(plan: PlanDefinition) -> str:
    return plan.preview_size.runs if plan.preview_size else 'None'


def _included_seats(plan: PlanDefinition) -> str:
    return str(plan.included_seats) if plan.has_seats else 'None'



def _live_previews(plan: PlanDefinition) -> str:
    return 'No limit' if plan.max_live_previews is None else str(plan.max_live_previews)


def compare_sections() -> tuple[CompareSection, ...]:
    """The rows that differ between plans. What every plan has is added
    by the page, from its own copy, as rows ticked under every plan. A
    price is added by the page too, in the reader's currency, which the
    server can't know."""
    listed = _listed()
    return (
        CompareSection(
            key='seats',
            title='Seats',
            rows=(
                _row(listed, 'Included in the price', _included_seats),
            ),
        ),
        CompareSection(
            key='credits',
            title='Credits',
            rows=(
                _row(listed, 'AI credits each month', lambda p: f'{p.monthly_credits:,}'),
                _row(listed, 'Discount when you buy more credits', _discount),
            ),
        ),
        CompareSection(
            key='previews',
            title='Live previews of Blueprint projects',
            rows=(
                _row(listed, 'What each preview runs', _preview_runs),
                _row(listed, 'Size of each preview', _preview_size),
                _row(listed, 'Previews running at the same time', _live_previews),
            ),
        ),
    )
