"""Admin-scoped project-member URLs. All routes require
`can_manage_team_projects` (enforced inside the views).

The sibling daily-summaries feed lives in `apps.standups.urls` (mounted
under the same `/api/organizations/` prefix) — the standups app owns
that route with its model and view.
"""

from django.urls import path

from apps.organizations.views import (
    OrgRealProjectDetailView,
    OrgRealProjectListView,
    OrgWorkspaceProjectArchiveView,
    OrgWorkspaceProjectRestoreView,
    OrgWorkspaceProjectSummaryView,
    ProjectOverviewView,
    ProjectSprintArchiveView,
    ProjectSprintDetailView,
    ProjectSprintListView,
    ProjectSprintReopenView,
    ProjectMemberDetailView,
    ProjectMemberListView,
)

urlpatterns = [
    path(
        '<uuid:org_id>/projects/',
        OrgRealProjectListView.as_view(),
        name='organization-workspace-projects',
    ),
    # Before the detail route, though `summary` could never be read
    # as a uuid — the order says which one is meant.
    path(
        '<uuid:org_id>/projects/summary/',
        OrgWorkspaceProjectSummaryView.as_view(),
        name='organization-workspace-projects-summary',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/',
        OrgRealProjectDetailView.as_view(),
        name='organization-workspace-project-detail',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/overview/',
        ProjectOverviewView.as_view(),
        name='organization-project-overview',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/archive/',
        OrgWorkspaceProjectArchiveView.as_view(),
        name='organization-workspace-project-archive',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/restore/',
        OrgWorkspaceProjectRestoreView.as_view(),
        name='organization-workspace-project-restore',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/sprints/',
        ProjectSprintListView.as_view(),
        name='organization-project-sprints',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/sprints/<uuid:sprint_id>/',
        ProjectSprintDetailView.as_view(),
        name='organization-project-sprint-detail',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/sprints/<uuid:sprint_id>/archive/',
        ProjectSprintArchiveView.as_view(),
        name='organization-project-sprint-archive',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/sprints/<uuid:sprint_id>/reopen/',
        ProjectSprintReopenView.as_view(),
        name='organization-project-sprint-reopen',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/members/',
        ProjectMemberListView.as_view(),
        name='organization-project-members',
    ),
    path(
        '<uuid:org_id>/projects/<uuid:project_id>/members/<uuid:membership_id>/',
        ProjectMemberDetailView.as_view(),
        name='organization-project-member-detail',
    ),
]
