"""`PreviewPlan` — everything a workspace's plan says about a project's
previews, read in one place.

Whether it may have one at all (a trial that ended, a payment long
overdue), what size it gets, how long it stays awake, and whether there
is room for another live one. Nothing else in previews reads billing: a
plan rule that changes, changes here.
"""

from __future__ import annotations

from dataclasses import dataclass

from apps.billing.plans import PlanDefinition
from apps.projects.models import Project

from apps.previews.models import PreviewEnvironment

__all__ = ['LIVE_PREVIEWS_METRIC', 'PreviewPlan']

#: The cap a 402 names when there is no room for another live preview.
LIVE_PREVIEWS_METRIC = 'live_previews'


@dataclass(frozen=True)
class PreviewPlan:
    #: Why the workspace may not have previews now; None when it may.
    refusal: Exception | None
    #: The workspace's plan. None for a workspace with no plan, which the
    #: host's defaults cover and nothing caps.
    plan: PlanDefinition | None

    #: How the refusal names what it stops, mid-sentence.
    FEATURE = 'live previews'

    #: How long a preview with no size stays awake.
    IDLE_MINUTES = 30

    @classmethod
    def for_project(cls, project: Project) -> 'PreviewPlan':
        from apps.billing.mode import is_plan_mode_for
        from apps.billing.services import BillingSubjectService, PlanService
        from utils.capabilities import Capabilities

        # A workspace not on a plan runs its previews on the servers it links: its plan, if any, says nothing.
        if not is_plan_mode_for(project.organization):
            return cls(refusal=None, plan=None)
        subject = BillingSubjectService().for_organization(project.organization)
        if not subject.has_subscription:
            return cls(refusal=None, plan=None)
        # Standing: a trial that ended, a payment long overdue.
        refusal = Capabilities.for_user(project.user).check('plan.can_create', project=project).error
        return cls(refusal=refusal, plan=PlanService().get_plan_for(subject))

    @property
    def size(self):
        """What its previews get: the plan's preview size."""
        return self.plan.preview_size if self.plan else None

    @property
    def allowed(self) -> bool:
        return self.refusal is None

    @property
    def reason(self) -> str:
        """Empty when allowed; otherwise the sentence the 402 carries."""
        if self.refusal is None:
            return ''
        from apps.billing.quota_resolution import describe_refusal

        return describe_refusal(self.refusal, feature=self.FEATURE)

    @property
    def idle_minutes(self) -> int:
        return self.size.idle_minutes if self.size else self.IDLE_MINUTES

    def require(self, project: Project) -> None:
        """Raise the 402 when the plan stops a deploy: not allowed, or no
        room for another live preview."""
        from apps.billing.services import BillingSubjectService, QuotaService

        if self.refusal is not None:
            raise self.refusal
        QuotaService().require_under(
            BillingSubjectService().for_organization(project.organization),
            LIVE_PREVIEWS_METRIC,
            self.plan.max_live_previews if self.plan else None,
            lambda: self.live_elsewhere(project),
        )

    def deploy_refusal(self, project: Project) -> Exception | None:
        """What `require` would raise, without raising it."""
        from apps.billing.exceptions import BILLING_REFUSALS

        try:
            self.require(project)
        except BILLING_REFUSALS as exc:
            return exc
        return None

    @classmethod
    def describe(cls, refusal: Exception) -> str:
        """The sentence the preview page shows for a refusal."""
        from apps.billing.quota_resolution import describe_refusal

        return describe_refusal(refusal, feature=cls.FEATURE)

    @staticmethod
    def block_code(refusal: Exception) -> str:
        """Which plan problem a refusal is: every live preview the plan
        allows is up, or the workspace has no plan, its trial ended, or a
        payment is overdue."""
        from apps.billing.exceptions import QuotaExceeded

        return LIVE_PREVIEWS_METRIC if isinstance(refusal, QuotaExceeded) else refusal.code

    @staticmethod
    def live_in(organization_id) -> int:
        """The workspace's previews with a release up, asleep or not: what
        the plan's limit counts."""
        return PreviewPlan._live(organization_id).count()

    @staticmethod
    def live_elsewhere(project: Project) -> int:
        """The workspace's other previews with a release up. Redeploying
        this one never counts against itself."""
        return PreviewPlan._live(project.organization_id).exclude(project=project).count()

    @staticmethod
    def _live(organization_id):
        return PreviewEnvironment.objects.filter(project__organization_id=organization_id, live_release__isnull=False)
