"""`RecentProjects`: projects with when anyone on them last worked, most recently worked on first and never worked on
last."""

from __future__ import annotations

from django.db.models import F, Max, Q


class RecentProjects:
    @staticmethod
    def ordered(projects):
        return projects.annotate(
            last_activity=Max('memberships__last_active_at', filter=Q(memberships__removed_at__isnull=True)),
        ).order_by(F('last_activity').desc(nulls_last=True), 'name')
