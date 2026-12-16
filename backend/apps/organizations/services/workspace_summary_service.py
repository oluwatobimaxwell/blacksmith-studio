"""`WorkspaceSummaryService` — a workspace at a glance: how many
projects it holds and how many people are in it. Read by the overview
of a workspace with no team to manage (a personal one), where the
member and project panels have nothing to show."""

from __future__ import annotations

from django.db.models import Count, Q

from apps.organizations.enums import EnrollmentStatus, ManagerStatus
from apps.organizations.models import Enrollment, Organization, OrganizationManager


class WorkspaceSummaryService:
    def for_organization(self, organization: Organization) -> dict:
        from apps.projects.models import Project, ProjectStatus

        projects = Project.objects.filter(organization=organization).aggregate(
            active=Count('id', filter=Q(status=ProjectStatus.ACTIVE)),
            archived=Count('id', filter=Q(status=ProjectStatus.ARCHIVED)),
        )
        return {'projects': projects, 'members': self._people(organization)}

    @staticmethod
    def _people(organization: Organization) -> int:
        """Everyone in the workspace, once: its active members and its
        active managers, the owner among them."""
        members = set(
            Enrollment.objects.filter(
                organization=organization, status=EnrollmentStatus.ACTIVE, user__isnull=False,
            ).values_list('user_id', flat=True)
        )
        managers = set(
            OrganizationManager.objects.filter(
                organization=organization, status=ManagerStatus.ACTIVE, user__isnull=False,
            ).values_list('user_id', flat=True)
        )
        return len(members | managers)
