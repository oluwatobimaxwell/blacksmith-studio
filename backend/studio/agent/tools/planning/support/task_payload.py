"""`TaskPayload` — a task as the model reads it."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Task

__all__ = ['TaskPayload']


class TaskPayload:
    """Serialises a task for a tool result."""

    @staticmethod
    def of(task: Task) -> dict[str, Any]:
        return {
            'id': str(task.id),
            'code': task.code,
            'sprint_id': str(task.sprint_id),
            'title': task.title,
            'description': task.description,
            # A Flow ticket's intent, written in Plan; its spec is the description.
            'intent': task.intent or None,
            'status': task.status,
            'priority': task.priority,
            'assignee_user_id': (
                str(task.assignee_user_id) if task.assignee_user_id else None
            ),
            'assignee_agent_slug': task.assignee_agent_slug or None,
            'order': task.order,
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'completed_at': task.completed_at.isoformat() if task.completed_at else None,
            'enrichment_error': task.enrichment_error or None,
            'github_branch': task.github_branch or None,
            'github_pr_number': task.github_pr_number,
            'github_pr_url': task.github_pr_url or None,
            'completion_note': task.completion_note or None,
            'is_locked': task.is_locked,
        }
