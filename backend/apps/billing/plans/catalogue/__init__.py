"""The plans a database starts with: each kind's pricing table, under its
workspace kind, the personal and school trials, the free personal and hiring
plans, and the preview sizes they name. A personal workspace trials and then
goes free, a school trials and then chooses a plan, a hiring one starts free,
and a team starts with no plan."""

from apps.billing.plans.pricing import CataloguePlan
from .personal import PERSONAL_FREE, PERSONAL_PRICING, TRIAL
from .team import TEAM_PRICING
from .school import SCHOOL_PRICING, SCHOOL_TRIAL
from .hiring import HIRING_FREE, HIRING_PRICING
from .preview_sizes import PREVIEW_SIZES

#: Every plan, in catalogue order: the personal trial, then each kind's listed plans, personal and hiring led by
#: their free plans and school by its trial.
CATALOGUE: tuple[CataloguePlan, ...] = (
    TRIAL,
    PERSONAL_FREE,
    *PERSONAL_PRICING.plans(),
    *TEAM_PRICING.plans(),
    SCHOOL_TRIAL,
    *SCHOOL_PRICING.plans(),
    HIRING_FREE,
    *HIRING_PRICING.plans(),
)

#: Each kind that sells seats, by its `OrganizationKind` value.
SEAT_PRICING = {pricing.kind: pricing for pricing in (TEAM_PRICING, SCHOOL_PRICING, HIRING_PRICING)}

__all__ = ['CATALOGUE', 'PREVIEW_SIZES', 'SEAT_PRICING', 'CataloguePlan']
