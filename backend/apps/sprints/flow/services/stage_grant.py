"""`StageGrant` — whether the turn under way may act for a stage's agent on a ticket now: mark its test cases as the
tester, approve its intent or spec as the reviewer. Only the stage agent's own turn, asked by Flow for this ticket and
this stage, while the stage is automatic and the ticket is still in it, and while Flow's run waits on that very turn.
Read under the ticket's lock, so a stage switched to manual or a ticket moved on refuses the next call. A person acts
through their own screens, or at their word through a turn their own message started (`at_persons_word`)."""

from __future__ import annotations

from django.db.models import Q

from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.models import FlowActionRun, FlowSettings, Task, TaskRun
from apps.sprints.services.runs.stage_turn import StageTurn

__all__ = ['StageGrant']


class StageGrant:
    NOT_FLOW = 'The project no longer runs on Flow.'

    @classmethod
    def at_persons_word(cls, turn: TaskRun | None, role: str, task: Task) -> str | None:
        """As `refusal`, but a turn a person's own message started may act too: the chat's own agent doing it at their
        word (marking cases it ran for them, say). A turn Flow started, to report or to do a stage's part, may not."""
        if turn is not None and not turn.flow:
            return None if FlowMode.applies(task.sprint.project) else cls.NOT_FLOW
        return cls.refusal(turn, role, task)

    @classmethod
    def refusal(cls, turn: TaskRun | None, role: str, task: Task) -> str | None:
        """Why `turn` may not act as `role` on `task`, in a sentence the agent reads, or None when it may. Call it
        inside the transaction that acts, after `FlowEntry.lock(task)`."""
        stage = StageTurn.of(turn)
        if stage is None or not stage.is_of(role, task):
            return f"Only Flow's {role}, in its own turn on this ticket, may do this. A person does it on the ticket."
        if not FlowMode.applies(task.sprint.project):
            return cls.NOT_FLOW
        settings = FlowSettings.objects.filter(project=task.sprint.project).first()
        if settings is None or not settings.is_automatic(task.status):
            return f'{task.get_status_display()} is not automatic any more: its owner does this part now.'
        if task.blocked_at is not None:
            return 'The ticket was handed to its owner: it waits on them now.'
        waiting = (
            FlowActionRun.waiting_on_agent()
            .filter(task=task)
            .filter(Q(turn=turn) | Q(turn__isnull=True, chat_id=turn.session_id))
        )
        if not waiting.exists():
            return 'Flow is not waiting on this turn for the ticket any more.'
        return None
