"""Standups URL routes.

Mounted under the `/api/organizations/` prefix (see the root urlconf)
because the feed is org-scoped and gated by the organizations
`CanManageTeamProjectsPermission` — the path deliberately mirrors the
sibling `.../projects/<project_id>/members/` route. The standups app
owns the route here; only the URL prefix is shared.
"""

from django.urls import path

from apps.standups.views import ProjectDailySummaryListView

urlpatterns = [
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/daily-summaries/',
        ProjectDailySummaryListView.as_view(),
        name='organization-project-daily-summaries',
    ),
]
