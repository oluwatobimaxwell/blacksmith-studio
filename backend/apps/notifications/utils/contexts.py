"""Notification context builders.

The dispatcher stores whatever `dict` a callsite hands it, and handlers
render URLs off that same dict. Passing project + workspace ids
inconsistently is what led to receipts shipping with `/projects/<id>/`
instead of `/<workspace>/projects/<id>/`. The helpers here make the
project-scoped shape a one-liner so no callsite forgets the workspace
segment."""

from __future__ import annotations

from typing import Any

from apps.projects.models import Project


def project_notification_context(
    project: Project, **extras: Any,
) -> dict[str, Any]:
    """Build a notification-dispatch context for a project-scoped event.

    Always populates `project_id` + `workspace_id` from the loaded
    project so downstream URL builders can prefix routes with the
    workspace segment without a per-request DB lookup. `extras` merge
    on top for event-specific payload (sprint_id, task_id, count, …)."""
    return {
        'project_id': str(project.id),
        'workspace_id': str(project.organization_id),
        **extras,
    }
