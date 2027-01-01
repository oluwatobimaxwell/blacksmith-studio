"""`FlowTicketMoves` — the moves of Flow tickets, oldest first, each with the stage actions it set off: what a ticket's
chat shows of the ticket's life between its turns. A move is the status change recorded on the ticket's history; an
action run belongs to the latest move it came from, of the same stages, made before it."""

from __future__ import annotations

from collections.abc import Iterable
from datetime import timedelta

from apps.sprints.flow.services.moves.flow_ticket_move import FlowTicketMove
from apps.sprints.models import FlowActionRun, SprintEvent, SprintEventAction, Task


#: What the studio calls whichever agent did something.
AGENT_NAME = 'Agent'


class FlowTicketMoves:
    #: A run is queued in the move's own transaction, a moment before or after its history line is written.
    SKEW = timedelta(seconds=5)

    def of(self, tasks: Iterable[Task]) -> list[FlowTicketMove]:
        tasks = list(tasks)
        moves = [self._move(event) for event in self._events(tasks)]
        runs = FlowActionRun.objects.filter(task__in=tasks).select_related('chat').order_by('created_at')
        for run in runs:
            move = self._move_of(moves, run)
            if move is not None:
                move.runs.append(run)
        self._mark_stopped(tasks, moves)
        return moves

    @staticmethod
    def _mark_stopped(tasks: list[Task], moves: list[FlowTicketMove]) -> None:
        """Each ticket's latest move into its stage now says why its agent stopped, if it did."""
        from apps.sprints.flow.lifecycle.actions.stage_restart import StageRestart

        for task in tasks:
            into = [move for move in moves if move.task.pk == task.pk and move.to_status == task.status]
            if into:
                into[-1].stopped = StageRestart.why_stopped(task)

    @staticmethod
    def _events(tasks: list[Task]):
        return (
            SprintEvent.objects.filter(task__in=tasks, action=SprintEventAction.TASK_STATUS_CHANGED)
            .select_related('task', 'actor_user')
            .order_by('created_at')
        )

    @staticmethod
    def _move(event: SprintEvent) -> FlowTicketMove:
        return FlowTicketMove(
            id=str(event.pk),
            task=event.task,
            from_status=str(event.payload.get('from', '')),
            to_status=str(event.payload.get('to', '')),
            at=event.created_at,
            by_name=FlowTicketMoves._by_name(event),
        )

    @staticmethod
    def _by_name(event: SprintEvent) -> str:
        """The person who moved it; any agent is "Agent", as the studio names every one of them."""
        from utils.display_name import display_name

        if event.actor_agent_slug:
            return AGENT_NAME
        return display_name(event.actor_user) if event.actor_user else ''

    def _move_of(self, moves: list[FlowTicketMove], run: FlowActionRun) -> FlowTicketMove | None:
        found = None
        for move in moves:
            if move.at > run.created_at + self.SKEW:
                break
            if (move.task.pk, move.from_status, move.to_status) == (run.task_id, run.from_status, run.to_status):
                found = move
        return found
