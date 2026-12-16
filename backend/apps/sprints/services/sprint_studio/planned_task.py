"""`PlannedTask` — one task as the sprint plan sends it."""

from __future__ import annotations

from dataclasses import dataclass, field

from apps.sprints.models import TaskDomain, TaskPriority

__all__ = ['PlannedTask']


@dataclass(frozen=True)
class PlannedTask:
    """`key` names the task within one save, so `depends_on` can point at a
    task that has no id yet; a task already on the sprint carries its `id`."""

    key: str
    title: str
    description: str = ''
    priority: str = TaskPriority.MEDIUM
    id: str | None = None
    depends_on: tuple[str, ...] = field(default_factory=tuple)
    #: The project member accountable for it; None leaves it unassigned.
    assignee_user_id: int | None = None
    #: The kind of work it is: frontend, backend and the like.
    domain: str = TaskDomain.GENERIC
