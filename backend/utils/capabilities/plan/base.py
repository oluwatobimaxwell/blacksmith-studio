"""`PlanCapability` — intermediate base for "is this workspace in good
standing with billing?"

Every plan includes every feature, so what is left is standing: a
workspace whose trial ended, or whose payment is long overdue, is refused
with that reason.

Scoped to a workspace: `organization`, or a `project` (its workspace
answers). The caller has to manage the workspace or hold a seat in it;
beyond that their role plays no part. Who may act is the org and project
capabilities' question, and an action that needs both checks both.

A denial is a 402, not a 403: the person can't do it *yet*, and the
payload says what changes that.
"""

from __future__ import annotations

from typing import Any

from utils.capabilities.base import Capability
from utils.capabilities.result import CapabilityResult
from utils.capabilities.plan._helpers import belongs_to, standing_refusal, workspace_in


class PlanCapability(Capability):
    def evaluate(self, user: Any, **scope: Any) -> CapabilityResult:
        organization = workspace_in(scope)
        if organization is None:
            return CapabilityResult.deny('No workspace in scope.')
        cache = scope.get('_cache')
        if not belongs_to(user, organization, cache):
            return CapabilityResult.deny("You aren't part of this workspace.")
        missing = self._standing(organization, cache)
        if missing is None:
            return CapabilityResult.allow()
        from apps.billing.quota_resolution import describe_refusal

        return CapabilityResult.deny(describe_refusal(missing), error=missing)

    @staticmethod
    def _standing(organization: Any, cache: dict[tuple, Any] | None) -> Exception | None:
        from apps.billing.mode import plan_limits_enforced_for

        if not plan_limits_enforced_for(organization):
            return None
        return standing_refusal(organization, cache)
