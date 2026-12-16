"""`WorkOverview` — a workspace's work and infrastructure in one read, for anyone in it: its live projects as the
reader may see them, each as `WorkRows` reads it; nothing about levels or learning."""

from __future__ import annotations

from apps.organizations.services.overviews.recent_projects import RecentProjects
from apps.organizations.services.overviews.work.visible_projects import VisibleProjects
from apps.organizations.services.overviews.work.work_rows import WorkRows


class WorkOverview:
    def build(self, user, organization, *, sees_all: bool) -> dict:
        from apps.projects.models import Project

        visible = VisibleProjects.of(user, organization, sees_all=sees_all)
        live = Project.objects.live_for(organization).filter(pk__in=visible.values('pk'))
        return {'projects': WorkRows.build(RecentProjects.ordered(live), user)}
