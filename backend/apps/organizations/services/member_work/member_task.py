"""`MemberTask` — one task as the members pages show it."""

from __future__ import annotations


class MemberTask:
    @staticmethod
    def read(task) -> dict:
        project = task.sprint.project
        return {
            'id': task.pk,
            'code': task.code,
            'title': task.title,
            'status': task.status,
            'project_id': project.pk,
            'project_name': project.name,
            'sprint_id': task.sprint_id,
            'completed_at': task.completed_at,
        }
