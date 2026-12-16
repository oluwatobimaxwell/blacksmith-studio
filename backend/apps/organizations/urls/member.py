"""Admin-scoped member-insight URLs. All routes require
`can_manage_members` (enforced inside each view) and accept the
target user's id as the second URL segment so the FE can address a
member directly without needing the enrollment row."""

from django.urls import path

from apps.organizations.views import (
    MemberActivityView,
    MemberSummaryView,
    MemberProjectsView,
    MemberRoleView,
    MemberWorkListView,
)

urlpatterns = [
    # The dashboard's member reads: a page of the roster, and the
    # roster in numbers.
    path(
        '<uuid:org_id>/member-activity/',
        MemberActivityView.as_view(),
        name='organization-member-activity',
    ),
    # The Members page: a page of members with their work, and one
    # member's work by project.
    path(
        '<uuid:org_id>/members/work/',
        MemberWorkListView.as_view(),
        name='organization-members-work',
    ),
    path(
        '<uuid:org_id>/members/<uuid:member_id>/role/',
        MemberRoleView.as_view(),
        name='organization-member-role',
    ),
    path(
        '<uuid:org_id>/member-summary/',
        MemberSummaryView.as_view(),
        name='organization-member-summary',
    ),
    path(
        '<uuid:org_id>/members/<int:user_id>/projects/',
        MemberProjectsView.as_view(),
        name='organization-member-projects',
    ),
]
