"""`BasePull` — one stage a Flow board fills on its own, from the stage before it: new work its settings ask for.
Work already owed a move waits in the stage's queue (`StageQueue`)."""

from __future__ import annotations

from collections.abc import Collection

from django.db.models import QuerySet

from apps.projects.models import Project
from apps.sprints.models import FlowSettings, Task


class BasePull:
    """What `FlowAutoPull` asks of each stage it fills. The queue is the stage before it, urgent work first as the
    board shows it, blocked tickets left out; each pull says which settings switch it on, which tickets it takes, and
    how it moves one in."""

    #: The stage it takes tickets from, and the one it fills.
    source: str
    target: str

    def applies(self, settings: FlowSettings) -> bool:
        """Whether the project's settings switch it on."""
        raise NotImplementedError

    def queue(self, project: Project) -> QuerySet[Task]:
        return (
            Task.objects.filter(sprint__project=project, sprint__is_backlog=True, status=self.source)
            .filter(blocked_at__isnull=True)
            .select_related('sprint__project', 'assignee_user')
            .order_by('-expedite', 'order', 'created_at')
        )

    def next(self, project: Project, *, passing_over: Collection = (), urgent_only: bool = False) -> Task | None:
        """The top ticket this would take. `passing_over`: tickets the caller already tried and could not take.
        `urgent_only`: `target` is full, so only urgent work, which goes in over the limit."""
        queue = self.queue(project).exclude(pk__in=passing_over)
        if urgent_only:
            queue = queue.filter(expedite=True)
        return next((task for task in queue if self.takes(task)), None)

    def takes(self, task: Task) -> bool:
        """Whether `task`, as it is saved now, is one this picks: read again under the board's lock before a pull."""
        return task.status == self.source and task.blocked_at is None and self.ready(task)

    def ready(self, task: Task) -> bool:
        """Whether a ticket waiting in `source`, not blocked, may move in."""
        raise NotImplementedError

    def take(self, task: Task) -> None:
        """Move `task` in, under the board's lock. Raises `StageFull` once the stage has no room."""
        raise NotImplementedError
