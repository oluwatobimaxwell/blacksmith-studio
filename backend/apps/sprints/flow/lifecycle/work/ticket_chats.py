"""`TicketChats` — the chats working a ticket, and the turn under way in any of them: what every agent action asks
before it starts, stops or wakes the ticket's agent."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.models import ProjectSession, Task, TaskRun
from apps.sprints.models.task_run import LIVE_RUN_STATES


class TicketChats:
    @staticmethod
    def of(task: Task) -> QuerySet[ProjectSession]:
        """The open chats working the ticket, the latest first."""
        return (
            ProjectSession.objects.filter(tickets__task=task, deleted_at__isnull=True)
            .distinct()
            .order_by('-updated_at')
        )

    @classmethod
    def live_turn(cls, task: Task) -> TaskRun | None:
        """A turn under way in one of the ticket's chats, or on the ticket itself."""
        from apps.sprints.services.runs.task_run_service import TaskRunService

        return (
            TaskRun.objects.filter(state__in=LIVE_RUN_STATES)
            .filter(session__in=cls.of(task))
            .select_related('session')
            .first()
        ) or TaskRunService.live_run_for(task)

    @classmethod
    def busy_chat(cls, task: Task) -> ProjectSession | None:
        """The ticket's chat a turn is under way in: an agent action waits on it rather than start another."""
        turn = cls.live_turn(task)
        return turn.session if turn is not None else None

    @classmethod
    def make_room(cls, task: Task, agent_slug: str | None, role: str = '') -> ActionResult | None:
        """Before `agent_slug` takes a turn on the ticket as `role` (a stage agent's, or '' for the chat's own
        agent): None when it can (no session open, or one of the same agent playing the same part between replies,
        which reads the next message), else a run waiting out the session there. A chat session stays open between
        replies, for an hour, so another's that is only waiting is asked to end, which takes seconds. With no
        `agent_slug`, any open session is ended, for an action that queues a new turn itself."""
        turn = cls.live_turn(task)
        if turn is None or cls.reads_next(turn, agent_slug, role):
            return None
        return ActionResult(
            chat=turn.session,
            waiting=True,
            waits_out=True,
            message='Waiting for the agent at work on the ticket to stop.',
        )

    @staticmethod
    def reads_next(turn: TaskRun, agent_slug: str | None, role: str = '') -> bool:
        """Whether `agent_slug` as `role` may take its turn with `turn` open: one of the same agent playing the same part
        between replies, which reads the next message. Else one only waiting between replies is asked to end, which
        takes seconds, and the caller waits it out."""
        from apps.sprints.models.run_phase import RunPhase
        from apps.sprints.services.runs.stage_turn import StageTurn
        from apps.sprints.services.task_work.session_ending import SessionEnding

        if turn.phase != RunPhase.READY:
            return False
        if turn.agent_slug == agent_slug and StageTurn.part_of(turn) == StageTurn.part(role):
            return True
        SessionEnding().ask(turn)
        return False

    @classmethod
    def wait_on_busy(cls, task: Task) -> ActionResult | None:
        """An agent action's run waiting on the turn under way on the ticket, or None when none is."""
        busy = cls.busy_chat(task)
        return ActionResult(chat=busy, waiting=True) if busy is not None else None
