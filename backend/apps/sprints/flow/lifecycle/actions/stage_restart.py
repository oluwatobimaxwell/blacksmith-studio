"""`StageRestart` — a ticket its owner unblocked starts its stage again: its agent's part that handed it back, or
that failed, runs once more, while it is still the ticket's (`StageAgentPart`). A ticket a person blocked whose agent
finished its part is left as it is: there is nothing to start again."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner
from apps.sprints.flow.lifecycle.actions.stage_agent_part import StageAgentPart
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, FlowMoment, Task


class StageRestart:
    def run(self, task: Task, *, handed_back: bool) -> None:
        """`handed_back`: an agent had handed the ticket back, read before the unblock cleared it."""
        stage = StageRegistry.of(task.status)
        if stage is None or FlowActionRun.under_way(task.pk).exists():
            return
        parts = [cls.__name__ for cls in stage.entering if cls().agent_slug()]
        latest = (
            FlowActionRun.objects.filter(task=task, moment=FlowMoment.ENTERED, to_status=task.status, action__in=parts)
            .select_related('task__sprint__project')
            .order_by('-created_at')
            .first()
        )
        if latest is None or not (handed_back or latest.status == FlowActionRunStatus.FAILED):
            return
        if (action := StageAgentPart.of(latest)) is not None:
            FlowActionRunner().queue_again(latest, action)
