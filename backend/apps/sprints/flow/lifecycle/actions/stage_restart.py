"""`StageRestart` — a ticket its owner unblocked starts its stage again: its agent's part that handed it back, or
that failed, runs once more, while it is still the ticket's (`StageAgentPart`). A ticket a person blocked whose agent
finished its part is left as it is: there is nothing to start again."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner
from apps.sprints.flow.lifecycle.actions.stage_agent_part import StageAgentPart
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, FlowMoment, Task


class StageRestart:
    def run(self, task: Task, *, handed_back: bool, note: str = '') -> None:
        """`handed_back`: an agent had handed the ticket back, read before the unblock cleared it. The part carries on
        where it stopped, with `note` for its agent."""
        latest = self.stopped_part(task, handed_back=handed_back)
        if latest is not None and (action := StageAgentPart.of(latest)) is not None:
            FlowActionRunner().queue_again(latest, action, note=note)

    @staticmethod
    def stopped_part(task: Task, *, handed_back: bool) -> FlowActionRun | None:
        """The stage agent's part to start again: its latest in the ticket's stage, when it failed or its agent handed
        the ticket back and nothing else is under way. None when there is nothing to start again."""
        stage = StageRegistry.of(task.status)
        if stage is None or FlowActionRun.under_way(task.pk).exists():
            return None
        parts = [cls.__name__ for cls in stage.entering if cls().agent_slug()]
        latest = (
            FlowActionRun.objects.filter(task=task, moment=FlowMoment.ENTERED, to_status=task.status, action__in=parts)
            .select_related('task__sprint__project')
            .order_by('-created_at')
            .first()
        )
        if latest is None or not (handed_back or latest.status == FlowActionRunStatus.FAILED):
            return None
        return latest

    @classmethod
    def why_stopped(cls, task: Task) -> str:
        """Why the ticket's stage agent stopped, in a sentence, while its part may be picked up again; '' when there is
        nothing to pick up."""
        part = cls.stopped_part(task, handed_back=bool(task.blocked_by_agent_slug))
        if part is None:
            return ''
        return part.message if part.status == FlowActionRunStatus.FAILED and part.message else task.blocked_reason
