"""`SprintPayload` — a sprint as the model reads it."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Sprint

from studio.agent.tools.planning.support.task_payload import TaskPayload

__all__ = ['SprintPayload']


class SprintPayload:
    """Serialises a sprint for a tool result, optionally with its tasks."""

    @staticmethod
    def of(sprint: Sprint, *, include_tasks: bool = False) -> dict[str, Any]:
        out = {
            'id': str(sprint.id),
            'number': sprint.number,
            'code': sprint.code,
            'name': sprint.name,
            'goal': sprint.goal,
            'status': sprint.status,
            'level': sprint.level,
            'start_date': sprint.start_date.isoformat(),
            'end_date': sprint.end_date.isoformat(),
            'started_at': sprint.started_at.isoformat() if sprint.started_at else None,
            'completed_at': sprint.completed_at.isoformat() if sprint.completed_at else None,
            'archived_at': sprint.archived_at.isoformat() if sprint.archived_at else None,
            'is_overdue': sprint.is_overdue,
            'task_counts': sprint.task_stats(),
            'member_count': sprint.members.count(),
            'is_locked': sprint.is_locked,
        }
        if include_tasks:
            out['tasks'] = [TaskPayload.of(t) for t in sprint.tasks.all()]
        return out
