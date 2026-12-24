"""`FlowNextBuild` — the ticket a Flow board pulls into Build next."""

from __future__ import annotations

from apps.projects.models import Project
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.models import Task, TaskStatus


class FlowNextBuild:
    """The top ticket in Specs that Build would take but for room, urgent work first as the board shows it: an
    approved spec, an owner still on the project, no unfinished dependency, not blocked, and an owner with room for
    more unless it is urgent."""

    def next(self, project: Project) -> Task | None:
        specs = (
            Task.objects.filter(sprint__project=project, sprint__is_backlog=True, status=TaskStatus.SPECS)
            .filter(blocked_at__isnull=True)
            .select_related('sprint__project', 'assignee_user')
            .order_by('-expedite', 'order', 'created_at')
        )
        return next((task for task in specs if self.takes(task)), None)

    @staticmethod
    def takes(task: Task) -> bool:
        """Whether `task`, as it is saved now, is one this picks: read again under the board's lock before a pull."""
        from apps.sprints.flow.lifecycle.stages.on_build.rules.owner_has_share import OwnerHasShare

        return (
            task.status == TaskStatus.SPECS
            and task.blocked_at is None
            and FlowEntry.ready(task, TaskStatus.BUILD)
            and OwnerHasShare.lets_in(task, task.status, TaskStatus.BUILD)
        )
