"""`SwitchPlanChanged` — the switch confirmed is no longer the one it would make."""

from __future__ import annotations

from apps.sprints.flow.services.switch.switch_plan import SwitchPlan


class SwitchPlanChanged(Exception):
    """The project's work changed between the preview and the confirmation, so nothing was switched. Carries the plan
    as it stands now, for the person to read again."""

    def __init__(self, plan: SwitchPlan) -> None:
        super().__init__('The changes this switch makes are not the ones shown any more. Check them again.')
        self.plan = plan
