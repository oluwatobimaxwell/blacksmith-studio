"""`StageAgentPart` — a run of an agent's part of an automatic stage, still the ticket's: still due as `RunStillDue`
reads it (its stage not left, the project still on Flow), the ticket not handed to its owner, and the stage still
automatic. Such a part that failed is tried again or handed back (`FailedStageRun`), and one handed back starts again
as its ticket is unblocked (`StageRestart`)."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.actions.run_still_due import RunStillDue
from apps.sprints.models import FlowActionRun, FlowMoment


class StageAgentPart:
    @staticmethod
    def of(run: FlowActionRun) -> BaseAction | None:
        """The run's action while it is such a part, else None. Reads the ticket's stage and block fresh."""
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
        from apps.sprints.flow.services.flow_settings_service import FlowSettingsService

        action = StageRegistry.action_of(run)
        if action is None or not action.agent_slug() or run.moment != FlowMoment.ENTERED:
            return None
        if RunStillDue.why_not(run, action) is not None:
            return None
        task = run.task
        task.refresh_from_db(fields=['blocked_at'])
        if task.blocked_at is not None or not FlowSettingsService.is_automatic(task.sprint.project, run.to_status):
            return None
        return action
