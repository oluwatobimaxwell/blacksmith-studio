from __future__ import annotations

from datetime import timedelta

from django.db.models import Case, Count, IntegerField, OuterRef, Q, QuerySet, Subquery, Value, When
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.projects.models import Project
from apps.sprints.flow.services.flow_board_view import FlowBoardView
from apps.sprints.flow.services.flow_limits import FlowLimits
from apps.sprints.flow.services.flow_stage_count import FlowStageCount
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.flow.services.flow_ticket_reading import FlowTicketReading
from apps.sprints.models import Task, TaskStatus, TaskStatusChange


class FlowBoard:
    """A Flow project's board as it stands now, besides its tickets: the columns, what waits for room, and who each
    ticket waits on, oldest first."""

    #: The columns, in the order the board shows them. Maintain sits apart, last.
    COLUMNS: tuple[str, ...] = (*FlowStages.ORDER, TaskStatus.MAINTAIN)
    #: Where a ticket can wait for room or on a person. Any stage holds a ticket an agent handed back.
    READ: tuple[str, ...] = (TaskStatus.PLAN, TaskStatus.SPECS, TaskStatus.REVIEW, TaskStatus.TEST, TaskStatus.DEPLOY)

    @staticmethod
    def done_since():
        """Done shows the tickets closed since then."""
        return timezone.now() - timedelta(days=FlowStages.DONE_DAYS)

    @classmethod
    def shown(cls, done_since=None) -> Q:
        """The tickets the board shows: every one on a stage, and Done only since `done_since`."""
        since = done_since or cls.done_since()
        return Q(status__in=FlowStages.FLOW_ONLY) | Q(status=TaskStatus.DONE, completed_at__gte=since)

    @classmethod
    def ordered(cls, tasks: QuerySet[Task]) -> QuerySet[Task]:
        """In the order the board shows them: column by column, the urgent ticket first in its column, then by the
        board's own order."""
        column = Case(
            *(When(status=status, then=Value(at)) for at, status in enumerate(cls.COLUMNS)),
            default=Value(len(cls.COLUMNS)),
            output_field=IntegerField(),
        )
        return tasks.annotate(_column=column).order_by('_column', '-expedite', 'order', 'created_at')

    def read(self, project: Project) -> FlowBoardView:
        # Lazy: the sprints services load Flow's.
        from apps.sprints.services import ProjectBacklog

        board = ProjectBacklog().for_project(project)
        done_since = self.done_since()
        stages = self._stages(board, FlowLimits(project).all(), done_since)
        reading = FlowTicketReading({column.stage: column for column in stages})
        standings = [(task, reading.read(task, since=task.entered_at)) for task in self._to_read(board)]
        return FlowBoardView(
            board_id=str(board.pk),
            done_since=done_since,
            stages=stages,
            waiting_for_room=[str(task.pk) for task, standing in standings if standing.waiting_for_room],
            waiting_on=sorted(
                (standing.wait for _, standing in standings if standing.wait is not None), key=lambda w: w.since
            ),
        )

    def _stages(self, board, limits, done_since) -> list[FlowStageCount]:
        counts = dict(
            Task.objects.filter(self.shown(done_since), sprint=board)
            .values('status')
            .annotate(n=Count('pk'))
            .values_list('status', 'n')
        )
        return [FlowStageCount(stage, counts.get(stage, 0), limits.get(stage)) for stage in self.COLUMNS]

    def _to_read(self, board):
        entered = (
            TaskStatusChange.objects.filter(task=OuterRef('pk'), to_status=OuterRef('status'))
            .order_by('-changed_at')
            .values('changed_at')[:1]
        )
        return (
            Task.objects.filter(Q(status__in=self.READ) | ~Q(blocked_by_agent_slug=''), sprint=board)
            .select_related('sprint__project')
            .annotate(entered_at=Coalesce(Subquery(entered), 'updated_at'))
        )
