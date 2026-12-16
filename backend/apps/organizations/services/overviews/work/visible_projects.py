"""`VisibleProjects` — a workspace's projects as one reader may see them: every one for someone who can run its
projects, otherwise those they are on."""

from __future__ import annotations


class VisibleProjects:
    @staticmethod
    def of(user, organization, *, sees_all: bool):
        from apps.projects.access import ProjectAccess
        from apps.projects.models import Project

        projects = Project.objects.filter(organization=organization)
        if sees_all:
            return projects
        return projects.filter(pk__in=ProjectAccess.projects_for(user).values('pk'))
