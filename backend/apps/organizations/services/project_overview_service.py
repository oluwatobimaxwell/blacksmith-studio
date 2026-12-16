"""`ProjectOverviewService` — one project, answered in numbers.

The admin's first question about a project is not "what happened
yesterday", it is "is this team strong, is the work moving, and is
the sprint going to land". Three aggregates answer it, and this
composes them so the surface makes one request instead of three.

Each block is its own service: the team's ladder, the board's
statuses, the sprints. They are useful apart — a panel that only
wants the board can ask for the board — and this is only the seam
that puts them in one response.
"""

from __future__ import annotations

from apps.organizations.services.project_sprint_service import ProjectSprintService
from apps.organizations.services.project_task_service import ProjectTaskService
from apps.organizations.services.project_team_service import ProjectTeamService

__all__ = ['ProjectOverviewService']


class ProjectOverviewService:
    def __init__(
        self,
        team_service: ProjectTeamService | None = None,
        task_service: ProjectTaskService | None = None,
        sprint_service: ProjectSprintService | None = None,
    ) -> None:
        self._team = team_service or ProjectTeamService()
        self._tasks = task_service or ProjectTaskService()
        self._sprints = sprint_service or ProjectSprintService()

    def overview_for(self, *, project_id, days: int = 7) -> dict:
        return {
            'days': days,
            'team': self._team.team_for(project_id=project_id, days=days),
            'tasks': self._tasks.tasks_for(project_id=project_id, days=days),
            'sprints': self._sprints.sprints_for(project_id=project_id),
        }
