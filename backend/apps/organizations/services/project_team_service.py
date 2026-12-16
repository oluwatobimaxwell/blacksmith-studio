"""`ProjectTeamService`: how many people one project has, and how much they have been writing up."""

from __future__ import annotations

from datetime import timedelta

from django.db.models import Max
from django.utils import timezone

__all__ = ['ProjectTeamService']


class ProjectTeamService:
    def team_for(self, *, project_id, days: int) -> dict:
        from apps.standups.models import DeveloperDailySummary

        updates = DeveloperDailySummary.objects.filter(project_id=project_id)
        return {
            'days': days,
            'developers': self.members(project_id).count(),
            'updates': updates.filter(summary_date__gte=self.since(days)).count(),
            'last_update_at': updates.aggregate(last=Max('created_at'))['last'],
        }

    @staticmethod
    def members(project_id):
        from apps.projects.models import ProjectMembership

        return ProjectMembership.objects.filter(project_id=project_id, removed_at__isnull=True)

    @staticmethod
    def since(days: int):
        return timezone.now().date() - timedelta(days=days)
