"""User-scoped aggregate counts for the dashboard + growth certificate."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

from django.db.models import Count, Q

from apps.sprints.models import BUILDING_STATUSES, Sprint, SprintStatus, Task, TaskStatus

from apps.users.services.user_stats_scope import UserStatsScope as _Scope

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

__all__ = ['UserStats', 'UserStatsService']


@dataclass(frozen=True, slots=True)
class UserStats:
    projects_count: int
    sprints_planned: int
    sprints_active: int
    sprints_completed: int
    tasks_in_progress: int
    tasks_done: int
    prs_opened: int
    branches_created: int


class UserStatsService:
    def get_stats_for(
        self,
        user: 'CustomUser',
        *,
        project: 'Project | None' = None,
        organization_id=None,
    ) -> UserStats:
        scope = _Scope(project=project, organization_id=organization_id)
        task_counts = self._tasks_for(user, scope).aggregate(
            in_progress=Count('id', filter=Q(status__in=BUILDING_STATUSES)),
            done=Count('id', filter=Q(status=TaskStatus.DONE)),
            prs=Count('id', filter=~Q(github_pr_url='')),
            branches=Count('id', filter=~Q(github_branch='')),
        )
        sprint_counts = self._sprints_for(user, scope).aggregate(
            planned=Count(
                'id', distinct=True, filter=Q(status=SprintStatus.PLANNED),
            ),
            active=Count(
                'id', distinct=True, filter=Q(status=SprintStatus.ACTIVE),
            ),
        )
        return UserStats(
            projects_count=self._projects_count(user, scope),
            sprints_planned=sprint_counts['planned'],
            sprints_active=sprint_counts['active'],
            sprints_completed=self._sprints_shipped(user, scope).count(),
            tasks_in_progress=task_counts['in_progress'],
            tasks_done=task_counts['done'],
            prs_opened=task_counts['prs'],
            branches_created=task_counts['branches'],
        )

    @staticmethod
    def _projects_count(user: 'CustomUser', scope: '_Scope') -> int:
        if scope.project is not None:
            return 1
        from apps.projects.access import ProjectAccess
        qs = ProjectAccess.projects_for(user)
        if scope.organization_id is not None:
            qs = qs.filter(organization_id=scope.organization_id)
        return qs.count()

    @staticmethod
    def _tasks_for(user: 'CustomUser', scope: '_Scope'):
        return scope.narrow(
            Task.objects.filter(assignee_user=user), 'sprint__project',
        )

    @staticmethod
    def _sprints_for(user: 'CustomUser', scope: '_Scope'):
        return scope.narrow(
            Sprint.objects.filter(tasks__assignee_user=user), 'project',
        ).distinct()

    @staticmethod
    def _sprints_shipped(user: 'CustomUser', scope: '_Scope'):
        return scope.narrow(
            Sprint.objects.filter(
                status=SprintStatus.COMPLETED,
                tasks__assignee_user=user,
                tasks__status=TaskStatus.DONE,
            ),
            'project',
        ).distinct()
