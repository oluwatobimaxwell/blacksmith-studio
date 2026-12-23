"""`WorkFence` — the one lock a project's work is written under, so a switch between Sprints and Flow never meets a
write half way.

Lock order: the project, then a sprint (the board on Flow), then a ticket. The switch holds the project for its whole
transaction; ticket creation, moves, status changes and sprint creation take it first too, then read the project's mode
again, so a write that waited behind a switch runs by the mode the switch left.
"""

from __future__ import annotations

from apps.projects.models import Project

__all__ = ['WorkFence']


class WorkFence:
    @staticmethod
    def hold(project_id) -> str:
        """The project locked for the rest of the transaction; its delivery mode as it is under the lock."""
        return Project.objects.select_for_update().filter(pk=project_id).values_list('delivery_mode', flat=True).get()

    @classmethod
    def hold_for(cls, project: Project) -> None:
        """`hold`, with `project` given the mode it has under the lock."""
        project.delivery_mode = cls.hold(project.pk)
