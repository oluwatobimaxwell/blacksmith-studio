"""`FlowNextBuild` — the ticket a Flow board pulls into Build next."""

from __future__ import annotations

from apps.projects.models import Project
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.models import Task, TaskStatus


class FlowNextBuild:
    """The top ticket in Specs, in the board's order, that Build would take but for room: an approved spec, an owner,
    no unfinished dependency, not blocked, and an owner with room for more."""

    def next(self, project: Project) -> Task | None:
        from apps.sprints.flow.lifecycle.stages.on_build.rules.owner_has_share import OwnerHasShare

        specs = (
            Task.objects.filter(sprint__project=project, sprint__is_backlog=True, status=TaskStatus.SPECS)
            .filter(blocked_at__isnull=True)
            .select_related('sprint__project')
            .order_by('order', 'created_at')
        )
        return next(
            (task for task in specs if FlowEntry.ready(task, TaskStatus.BUILD) and OwnerHasShare.has_room(task)),
            None,
        )
