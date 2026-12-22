from __future__ import annotations

from datetime import date, datetime

from django.db.models import Count, Q
from django.db.models.functions import Coalesce

from apps.projects.models import Project
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus

from apps.projects.services.project_dashboard.result.delivery_metrics import DeliveryMetrics
from apps.projects.services.project_dashboard.result.sprint_velocity import SprintVelocity

# Enough bars to read a trend; more than this turns the chart to noise.
MAX_VELOCITY_SPRINTS = 12


class DeliveryMetricsBuilder:
    def build(
        self, *, project: Project, start: datetime, end: datetime,
        date_from: date, date_to: date,
    ) -> DeliveryMetrics:
        live = list(
            self._live_sprints(
                project=project, start=start, end=end, date_from=date_from, date_to=date_to,
            ),
        )
        return DeliveryMetrics(
            sprints_completed=self._sprints_completed(project=project, start=start, end=end),
            tasks_planned=sum(sprint.planned for sprint in live),
            tasks_shipped=self._tasks_shipped(project=project, start=start, end=end),
            velocity=self._velocity(live),
        )

    @staticmethod
    def _sprints_completed(*, project: Project, start: datetime, end: datetime) -> int:
        # No status filter: an archived sprint keeps its completed_at.
        return Sprint.objects.filter(
            project=project, completed_at__gte=start, completed_at__lt=end,
        ).count()

    @staticmethod
    def _tasks_shipped(*, project: Project, start: datetime, end: datetime) -> int:
        # The stamped column, not the event log: a task walked back out
        # of done stops counting, and one done twice counts once.
        return Task.objects.filter(
            sprint__project=project, status=TaskStatus.DONE,
            completed_at__gte=start, completed_at__lt=end,
        ).count()

    @staticmethod
    def _live_sprints(
        *, project: Project, start: datetime, end: datetime, date_from: date, date_to: date,
    ):
        # Every sprint that was live during the window, newest first:
        # started by its end, and not finished before it began. A sprint
        # that completed or was archived early is judged by that date,
        # not by the end date it was planned for. `planned` is the
        # sprint's whole scope; `shipped` counts only what was done
        # inside the window, so the bars always add up to the "tasks
        # shipped" figure. Sprints with nothing planned have nothing to
        # say.
        finished_at = Coalesce('completed_at', 'archived_at')
        live = (
            Q(_finished_at__isnull=True, end_date__gte=date_from)
            | Q(_finished_at__gte=start)
        )
        return (
            Sprint.objects.annotate(_finished_at=finished_at)
            .filter(live, project=project, start_date__lte=date_to)
            .committed()
            .exclude(status=SprintStatus.PLANNED)
            .annotate(
                planned=Count(
                    'tasks',
                    filter=~Q(tasks__status__in=[TaskStatus.DRAFT, TaskStatus.CANCELLED]),
                ),
                shipped=Count(
                    'tasks',
                    filter=Q(
                        tasks__status=TaskStatus.DONE,
                        tasks__completed_at__gte=start,
                        tasks__completed_at__lt=end,
                    ),
                ),
            )
            .filter(planned__gt=0)
            .order_by('-start_date', '-number')
        )

    @staticmethod
    def _velocity(live: list[Sprint]) -> tuple[SprintVelocity, ...]:
        # The newest sprints as bars, oldest first on the chart.
        return tuple(
            SprintVelocity(
                sprint_id=sprint.id,
                number=sprint.number,
                code=sprint.code,
                name=sprint.name,
                status=sprint.status,
                start_date=sprint.start_date,
                end_date=sprint.end_date,
                planned=sprint.planned,
                shipped=sprint.shipped,
            )
            for sprint in reversed(live[:MAX_VELOCITY_SPRINTS])
        )
