"""`StageQueue` — one stage's queue on a project's Flow board: the tickets its room rules refused (`NoRoom`), waiting to
come in. The stage holds a ticket when it has no room, and lets the next one in once it has, with the move that was
asked, made as any move is. Every stage has one (`BaseStage.queue`); a stage with no limit never fills it."""

from __future__ import annotations

from itertools import groupby

from django.db import transaction
from django.db.models import BooleanField, ExpressionWrapper, Q, QuerySet

from apps.projects.models import Project
from apps.sprints.flow.services.flow_queued import FlowQueued
from apps.sprints.flow.services.wait_ends import WaitEnds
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
            FlowQueued(
                task_id=str(entry.task_id), stage=stage, place=place, blocked=entry.blocked, asked_by_id=entry.asked_by_id,
            )
            for stage, line in groupby(entries.only('task_id', 'stage', 'asked_by_id'), key=lambda entry: entry.stage)
            for place, entry in enumerate(line, start=1)
        ]

    @staticmethod
    def _in_line(project: Project) -> QuerySet[StageQueueEntry]:
        return (
            StageQueueEntry.objects.filter(task__sprint__project=project, state=StageQueueState.WAITING)
            .annotate(blocked=ExpressionWrapper(Q(task__blocked_at__isnull=False), output_field=BooleanField()))
            .order_by('blocked', '-task__expedite', 'created_at')
        )

    def hold(
        self,
        task: Task,
        *,
        actor: ActorContext | None,
        forced: bool,
        source: str = '',
        approved_part: str = '',
        publish: bool = True,
    ) -> int:
        """`task` waits for room here, with the move that was asked: answers its place in line, or 0 when it is no longer
        where the move was asked from (`source`), so nothing is held. Asked again, it keeps its place; a move into
        another stage asked before is let go. Under the board's lock, as every change to a queue is.

        `approved_part`: the move is the one approving that draft part asks, so it waits only while the project still
        asks it. A person asking the same move makes the wait theirs; an approval never takes over a person's.
        `publish=False`: the caller publishes the board once for many holds."""
        from apps.sprints.flow.services.flow_entry import FlowEntry

        asked_by = actor.user if actor is not None else None
        agent_slug = actor.agent_slug if actor is not None else ''
        with transaction.atomic():
            FlowEntry.lock(task)
            if source and task.status != source:
                return 0
            entry = StageQueueEntry.objects.select_for_update().filter(task=task, state=StageQueueState.WAITING).first()
            if entry is not None and entry.stage != self.stage:
                self._drop(entry, WaitEnds(StageQueueDrop.REPLACED))  # Published with the new wait below.
                entry = None
            if entry is not None and entry.approved_part and not approved_part:
                # A person asked it too: the wait becomes theirs, in the approval's place in line.
                entry.approved_part = ''
                entry.asked_by = asked_by
                entry.agent_slug = agent_slug
                entry.forced = forced
                entry.save(update_fields=['approved_part', 'asked_by', 'agent_slug', 'forced', 'updated_at'])
            if entry is None:
                StageQueueEntry.objects.create(
                    task=task,
                    stage=self.stage,
                    from_status=task.status,
                    asked_by=asked_by,
                    agent_slug=agent_slug,
                    forced=forced,
                    approved_part=approved_part,
                )
                if publish:
                    self.publish(self.project)
            return self.place_of(task)

    def place_of(self, task: Task) -> int:
        """Where `task` stands in line, counted from 1; 0 when it is not waiting here."""
        ids = list(self.waiting().values_list('task_id', flat=True))
        return ids.index(task.pk) + 1 if task.pk in ids else 0

    def admit(self) -> int:
        """Let waiting tickets in, in order, while there is room: returns how many went in. Each is read again under the
        board's lock first (`StageQueueAdmission`); one that may no longer come in, or that another rule now refuses,
        stops waiting, and whoever asked is told why."""
        from apps.sprints.flow.services.no_room import NoRoom

        admitted, dropped = 0, False
        for waiting in list(self.waiting()):
            if waiting.blocked:
                break  # Blocked tickets are at the bottom: none after this one may go in.
            try:
                moved = self._admit(waiting)
            except NoRoom as refused:
                if refused.FILLS_STAGE:
                    break
                continue
            if moved is None:
                continue  # Blocked since the queue was read: it keeps its place.
            admitted += moved  # Its move publishes the board.
            dropped = dropped or not moved
        if dropped:
            self.publish(self.project)
        return admitted

    @transaction.atomic
    def _admit(self, waiting: StageQueueEntry) -> bool | None:
        """One waiting ticket let in, or its wait ended: whether it went in; None when it is blocked now, so it keeps its
        place. A stage with no room raises `NoRoom`, and the ticket keeps its place."""
        from apps.sprints.flow.services.flow_entry import FlowEntry
        from apps.sprints.flow.services.stage_queue_admission import StageQueueAdmission
        from apps.sprints.services.exceptions import TaskMutationError
        from apps.sprints.services.tasks.task_service import TaskService
        from apps.sprints.flow.services.no_room import NoRoom

        task = waiting.task
        FlowEntry.lock(task)
        entry = StageQueueEntry.objects.select_for_update().filter(pk=waiting.pk, state=StageQueueState.WAITING).first()
        if entry is None:
            return False  # Stopped or replaced since it was read.
        if task.blocked_at is not None:
            return None
        ends = StageQueueAdmission.refusal(entry, task)
        if ends is None:
            try:
                TaskService().set_task_status(
                    actor=ActorContext(user=entry.asked_by, agent_slug=entry.agent_slug),
                    task=task,
                    status=self.stage,
                    force=entry.forced,
                )
                return True
            except NoRoom:
                raise
            except TaskMutationError as refused:
                ends = WaitEnds(StageQueueDrop.REFUSED, refused.said)
        self._drop(entry, ends, task=task)
        return False

    @staticmethod
    def cancel(task: Task, *, actor: ActorContext) -> None:
        """`actor` stops `task` waiting: whoever asked for the move, or somebody who manages the project's sprints."""
        from apps.projects.access import ProjectAccess
        from apps.sprints.flow.services.flow_entry import FlowEntry

        with transaction.atomic():
            FlowEntry.lock(task)
            project = task.sprint.project
            for entry in StageQueueEntry.objects.select_for_update().filter(task=task, state=StageQueueState.WAITING):
                if entry.asked_by_id != actor.user.pk:
                    ProjectAccess.require_can_manage_sprints(actor.user, project)
                StageQueue._drop(entry, WaitEnds(StageQueueDrop.CANCELLED))
                StageQueue.publish(project)

    @staticmethod
    def settle(task: Task) -> None:
        """`task`'s status changed: a wait for the stage it is in now is over, let in; any other is let go. The status
        change publishes the board."""
        for entry in StageQueueEntry.objects.filter(task=task, state=StageQueueState.WAITING):
            if entry.stage == task.status:
                entry.state = StageQueueState.ADMITTED
                entry.save(update_fields=['state', 'updated_at'])
            else:
                StageQueue._drop(entry, WaitEnds(StageQueueDrop.MOVED))

    @staticmethod
    def _drop(entry: StageQueueEntry, ends: WaitEnds, *, task: Task | None = None) -> bool:
        """The wait ends without the ticket let in; a refusal tells whoever asked why. The caller publishes the board."""
        entry.state = StageQueueState.DROPPED
        entry.dropped_because = ends.because
        entry.said = ends.said
        entry.save(update_fields=['state', 'dropped_because', 'said', 'updated_at'])
        if ends.because == StageQueueDrop.REFUSED and entry.asked_by_id is not None and task is not None:
            from apps.sprints.flow.services.wait_ended_notice import WaitEndedNotice

            transaction.on_commit(lambda: WaitEndedNotice.tell(entry, task))
        return True

    @staticmethod
    def publish(project: Project) -> None:
        """The board shows its queues live, once the change commits."""
        from apps.sprints.flow.services.flow_board_live import FlowBoardLive

        transaction.on_commit(lambda: FlowBoardLive().publish(project))
