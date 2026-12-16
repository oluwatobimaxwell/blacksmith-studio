"""`DigestSectionService` — the sprint-side sections of the morning
digest: work nobody has claimed, and sprints that ran past their end
date.

Both are org-scoped reads over the org's active sprints. Pure read +
reshape so the digest task stays thin and this stays unit-testable.
"""

from __future__ import annotations

from typing import Any

from django.db.models import Case, Count, IntegerField, Q, When
from django.utils import timezone


class DigestSectionService:
    # Kept short on purpose — the digest is a nudge, not a backlog
    # export. Anyone who wants the full list opens the sprint board.
    MAX_UNCLAIMED_ROWS: int = 5

    def unclaimed_rows(self, *, organization) -> list[dict[str, Any]]:
        """Open tasks in the org's active sprints that nobody — human
        or agent — has picked up. This is the section a developer can
        act on directly, so it leads the digest's call to action."""
        tasks = (
            self._unclaimed_qs(organization)
            .select_related('sprint', 'sprint__project')
            .annotate(priority_rank=self._priority_rank())
            .order_by('-priority_rank', 'created_at')
        )
        return [
            self._unclaimed_row(task)
            for task in tasks[:self.MAX_UNCLAIMED_ROWS]
        ]

    def unclaimed_total(self, *, organization) -> int:
        """Full count, so the digest can say "+7 more" without
        materialising rows it will not render."""
        return self._unclaimed_qs(organization).count()

    def overdue_rows(self, *, organization) -> list[dict[str, Any]]:
        """Active sprints past `end_date`. Mirrors what
        `sprints.flag_overdue_sprints` writes to `em_note` — that task
        keeps setting the note, this surfaces the same slip in the
        morning email."""
        from apps.sprints.models import CLOSED_STATUSES, Sprint, SprintStatus

        today = timezone.now().date()
        sprints = (
            Sprint.objects
            .filter(
                project__organization=organization,
                status=SprintStatus.ACTIVE,
                end_date__lt=today,
            )
            .select_related('project')
            .annotate(open_task_count=Count(
                'tasks', filter=~Q(tasks__status__in=CLOSED_STATUSES),
            ))
            .order_by('end_date')
        )
        return [
            {
                'sprint_id': str(sprint.pk),
                'sprint_code': sprint.code,
                'project_id': str(sprint.project_id),
                'project_name': sprint.project.name,
                'days_over': (today - sprint.end_date).days,
                'open_count': sprint.open_task_count,
            }
            for sprint in sprints
        ]

    # ── internals ────────────────────────────────────────────────────

    @staticmethod
    def _unclaimed_qs(organization):
        """Unassigned `todo` tasks under the org's active sprints.
        `assignee_user` XOR `assignee_agent_slug` is a model-level
        constraint, so unclaimed means both are empty."""
        from apps.sprints.models import SprintStatus, Task, TaskStatus

        return Task.objects.filter(
            sprint__project__organization=organization,
            sprint__status=SprintStatus.ACTIVE,
            status=TaskStatus.TODO,
            assignee_user__isnull=True,
            assignee_agent_slug='',
        )

    @staticmethod
    def _priority_rank():
        """`TaskPriority` is a text field, so a plain `-priority` sorts
        alphabetically (medium, low, high). Rank it explicitly."""
        from apps.sprints.models import TaskPriority

        return Case(
            When(priority=TaskPriority.HIGH, then=3),
            When(priority=TaskPriority.MEDIUM, then=2),
            When(priority=TaskPriority.LOW, then=1),
            default=0,
            output_field=IntegerField(),
        )

    @staticmethod
    def _unclaimed_row(task) -> dict[str, Any]:
        sprint = task.sprint
        return {
            'task_id': str(task.pk),
            'title': task.title,
            'priority': task.priority,
            'domain': task.domain,
            'sprint_code': sprint.code if sprint else '',
            'project_id': str(sprint.project_id) if sprint else '',
            'project_name': sprint.project.name if sprint else '',
        }
