"""`ActiveSprints` — each project's running sprint, with its tasks counted in the same query."""

from __future__ import annotations


class ActiveSprints:
    @staticmethod
    def rows(project_ids) -> dict:
        """`{project_id: Sprint}`, the newest running sprint of each, its task counts read with it."""
        from apps.sprints.models import Sprint, SprintStatus

        sprints = (
            Sprint.objects.filter(project_id__in=project_ids, status=SprintStatus.ACTIVE)
            .with_task_stats()
            .select_related('kickoff_call')
            .order_by('project_id', '-start_date')
        )
        out: dict = {}
        for sprint in sprints:
            out.setdefault(sprint.project_id, sprint)
        return out

    @staticmethod
    def reading(sprint) -> dict:
        """The sprint as an overview shows it: its name and number, when it ends, and its tasks done of those in
        scope, drafts and cancelled ones left out."""
        stats = sprint.task_stats()
        return {
            'id': sprint.pk,
            'name': sprint.name,
            'number': sprint.number,
            'end_date': sprint.end_date,
            'tasks_done': stats['completed'],
            'tasks_total': stats['total'] - stats['draft'] - stats['cancelled'],
        }

    @classmethod
    def by_project(cls, project_ids) -> dict:
        return {project_id: cls.reading(sprint) for project_id, sprint in cls.rows(project_ids).items()}
