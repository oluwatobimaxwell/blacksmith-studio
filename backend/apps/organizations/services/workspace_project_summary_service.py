"""`WorkspaceProjectSummaryService` — the org's projects in numbers.

How many there are, how many are one person's, and how many have
moved inside the window. Three aggregates in one statement, so the figures
are the organisation's rather than the first page's, and asking costs
the same at four projects or four hundred.

It was a hundred rows fetched to count two things, which is a count
that quietly stops being true at the hundred-and-first project.

`solo` is a fact about a project, not a complaint: most projects here
are built by one person, and a board that calls every one of them
short-handed is a board nobody reads twice.
"""

from __future__ import annotations

from datetime import timedelta

from django.db.models import Count, Exists, OuterRef, Q, QuerySet
from django.utils import timezone

from apps.projects.models import Project, ProjectMembership
from apps.scaffolds.services import ScaffoldRecords

__all__ = ['WorkspaceProjectSummaryService', 'org_projects']


def org_projects(org_id) -> QuerySet[Project]:
    """The org's projects annotated with their active
    `developer_count` — shared by the list, the detail and the
    summary so all three carry the same shape."""
    return (
        Project.objects
        .filter(organization_id=org_id)
        .select_related('codebase_snapshot', *ScaffoldRecords.names())
        .annotate(
            developer_count=Count(
                'memberships',
                filter=Q(memberships__removed_at__isnull=True),
                distinct=True,
            ),
        )
    )


class WorkspaceProjectSummaryService:
    def summarize(self, *, org_id, days: int = 7) -> dict:
        """A project nobody has touched inside the window has
        stalled; one nobody has joined is solo.

        Solo asks whether anybody *besides the owner* is on the
        project. Creating a project enrols its owner, so "no active
        memberships" — what the dashboard used to look for — is a
        condition that can never be true, and the count it printed
        was always zero.

        It asks with an `Exists` rather than by counting memberships
        and filtering on the count, which is an aggregate of an
        aggregate and also comes back zero.
        """
        since = timezone.now() - timedelta(days=days)
        staffed = ProjectMembership.objects.filter(
            project_id=OuterRef('pk'), removed_at__isnull=True,
        ).exclude(user_id=OuterRef('user_id'))

        summary = (
            Project.objects
            .filter(organization_id=org_id)
            .aggregate(
                total=Count('id'),
                solo=Count('id', filter=~Exists(staffed)),
                moving=Count('id', filter=Q(updated_at__gte=since)),
            )
        )
        summary['days'] = days
        return summary
