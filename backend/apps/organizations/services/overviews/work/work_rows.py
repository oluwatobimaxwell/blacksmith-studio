"""`WorkRows` — each project as the workspace's pages show it: its running sprint and how it stands, its lasting
environments and its open pull requests, whether it is archived or still being set up, and whether the reader is on
it. A fixed set of reads for the projects given, plus each sprint's health and each environment's own."""

from __future__ import annotations

from apps.organizations.services.overviews.active_sprints import ActiveSprints
from apps.organizations.services.overviews.work.open_pull_requests import OpenPullRequests
from apps.organizations.services.overviews.work.project_environments import ProjectEnvironments


class WorkRows:
    @staticmethod
    def build(projects, user) -> list[dict]:
        from apps.projects.access import ProjectAccess
        from apps.projects.models import SetupStatus
        from apps.sprints.services.sprint_health import SprintHealthService

        projects = list(projects)
        ids = [project.pk for project in projects]
        running = ActiveSprints.rows(ids)
        health = SprintHealthService()
        sprints = {
            project_id: {**ActiveSprints.reading(sprint), 'health': health.compute(sprint)}
            for project_id, sprint in running.items()
        }
        pull_requests = OpenPullRequests.by_project([sprint.pk for sprint in running.values()])
        environments = ProjectEnvironments.by_project(ids)
        # Whether the reader opens it, rather than its roster: a project they are on, or any of a team they own.
        mine = set(ProjectAccess.projects_for(user).filter(pk__in=ids).values_list('pk', flat=True))
        return [
            {
                'id': project.pk,
                'name': project.name,
                'status': project.status,
                'setup_complete': project.setup_status == SetupStatus.COMPLETE,
                'is_member': project.pk in mine,
                'last_activity': project.last_activity,
                'sprint': sprints.get(project.pk),
                'environments': environments.get(project.pk, []),
                'pull_requests': pull_requests.get(project.pk, OpenPullRequests.empty()),
            }
            for project in projects
        ]
