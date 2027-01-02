"""`StageQueue` — one stage's queue on a project's Flow board: the tickets its room rules refused (`NoRoom`), waiting to
come in. The stage holds a ticket when it has no room, and lets the next one in once it has, with the move that was
asked, made as any move is. Every stage has one (`BaseStage.queue`); a stage with no limit never fills it."""

from __future__ import annotations

from itertools import groupby

from django.db import transaction
from django.db.models import BooleanField, ExpressionWrapper, Q, QuerySet

from apps.projects.models import Project
from apps.sprints.flow.services.flow_queued import FlowQueued
from apps.sprints.models import StageQueueDrop, StageQueueEntry, StageQueueState, Task
from apps.sprints.services.actor import ActorContext

__all__ = ['StageQueue']


class StageQueue:
    def __init__(self, project: Project, stage: str) -> None:
        self.project = project
        self.stage = stage

    def waiting(self) -> QuerySet[StageQueueEntry]:
        """In the order they are let in: tickets not blocked first, urgent ahead, then by when the move was asked; blocked
        tickets at the bottom, in the same order, passed over until they are unblocked."""
        return StageQueue._in_line(self.project).filter(stage=self.stage).select_related('task__sprint__project', 'asked_by')

    @staticmethod
    def stages_waiting(project: Project) -> set[str]:
        """The stages on `project`'s board with a ticket waiting to come in."""
        return set(
            StageQueueEntry.objects.filter(task__sprint__project=project, state=StageQueueState.WAITING)
            .values_list('stage', flat=True)
            .distinct()
        )

    @staticmethod
    def on_board(project: Project) -> list[FlowQueued]:
        """Every ticket waiting on `project`'s board, stage by stage, in the order each stage lets them in."""
        entries = StageQueue._in_line(project).order_by('stage', 'blocked', '-task__expedite', 'created_at')
        return [
            FlowQueued(task_id=str(entry.task_id), stage=stage, place=place, blocked=entry.blocked)
            for stage, line in groupby(entries.only('task_id', 'stage'), key=lambda entry: entry.stage)
            for place, entry in enumerate(line, start=1)
        ]

    @staticmethod
    def _in_line(project: Project) -> QuerySet[StageQueueEntry]:
        return (
            StageQueueEntry.objects.filter(task__sprint__project=project, state=StageQueueState.WAITING)
            .annotate(blocked=ExpressionWrapper(Q(task__blocked_at__isnull=False), output_field=BooleanField()))
            .order_by('blocked', '-task__expedite', 'created_at')
        )

    def hold(self, task: Task, *, actor: ActorContext | None, forced: bool) -> int:
        """`task` waits for room here, with the move that was asked: answers its place in line. Asked again, it keeps
        its place; a move into another stage asked before is let go."""
        entry = StageQueueEntry.objects.filter(task=task, state=StageQueueState.WAITING).first()
        if entry is not None and entry.stage != self.stage:
            self._drop(entry, StageQueueDrop.REPLACED)  # Published with the new wait below.
            entry = None
        if entry is None:
            StageQueueEntry.objects.create(
                task=task,
                stage=self.stage,
                from_status=task.status,
                asked_by=actor.user if actor is not None else None,
                agent_slug=actor.agent_slug if actor is not None else '',
                forced=forced,
            )
            self._changed(self.project)
        return self.place_of(task)

    def place_of(self, task: Task) -> int:
        """Where `task` stands in line, counted from 1; 0 when it is not waiting here."""
        ids = list(self.waiting().values_list('task_id', flat=True))
        return ids.index(task.pk) + 1 if task.pk in ids else 0

    def admit(self) -> int:
        """Let waiting tickets in, in order, while there is room: returns how many went in. A ticket refused for
        another reason now stops waiting, and says why."""
        from apps.sprints.flow.services.no_room import NoRoom
        from apps.sprints.services.exceptions import TaskMutationError
        from apps.sprints.services.tasks.task_service import TaskService

        admitted, dropped = 0, False
        for entry in list(self.waiting()):
            task = entry.task
            if task.blocked_at is not None:
                break  # Blocked tickets are at the bottom: none after this one may go in.
            if task.status != entry.from_status:
                dropped = self._drop(entry, StageQueueDrop.MOVED)
                continue
            try:
                TaskService().set_task_status(actor=self._asker(entry), task=task, status=self.stage, force=entry.forced)
            except NoRoom as refused:
                if refused.FILLS_STAGE:
                    break
                continue
            except TaskMutationError as refused:
                dropped = self._drop(entry, StageQueueDrop.REFUSED, said=refused.said)
                continue
            admitted += 1  # Its move publishes the board.
        if dropped:
            self._changed(self.project)
        return admitted

    @staticmethod
    def cancel(task: Task, *, actor: ActorContext) -> None:
        """`actor` stops `task` waiting: whoever asked for the move, or somebody who manages the project's sprints."""
        from apps.projects.access import ProjectAccess

        project = task.sprint.project
        for entry in StageQueueEntry.objects.filter(task=task, state=StageQueueState.WAITING):
            if entry.asked_by_id != actor.user.pk:
                ProjectAccess.require_can_manage_sprints(actor.user, project)
            StageQueue._drop(entry, StageQueueDrop.CANCELLED)
            StageQueue._changed(project)

    @staticmethod
    def settle(task: Task) -> None:
        """`task`'s status changed: a wait for the stage it is in now is over, let in; any other is let go. The status
        change publishes the board."""
        for entry in StageQueueEntry.objects.filter(task=task, state=StageQueueState.WAITING):
            if entry.stage == task.status:
                entry.state = StageQueueState.ADMITTED
                entry.save(update_fields=['state', 'updated_at'])
            else:
                StageQueue._drop(entry, StageQueueDrop.MOVED)

    def _asker(self, entry: StageQueueEntry) -> ActorContext:
        """The move is made as whoever asked it, or the project's owner when they are gone."""
        return ActorContext(user=entry.asked_by or self.project.user, agent_slug=entry.agent_slug)

    @staticmethod
    def _drop(entry: StageQueueEntry, because: str, *, said: str = '') -> bool:
        """The wait ends without the ticket let in. The caller publishes the board."""
        entry.state = StageQueueState.DROPPED
        entry.dropped_because = because
        entry.said = said
        entry.save(update_fields=['state', 'dropped_because', 'said', 'updated_at'])
        return True

    @staticmethod
    def _changed(project: Project) -> None:
        """The board shows its queues live."""
        from apps.sprints.flow.services.flow_board_live import FlowBoardLive

        transaction.on_commit(lambda: FlowBoardLive().publish(project))
