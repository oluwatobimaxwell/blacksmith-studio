"""Enrollment routes — admin lifecycle + the invitee-facing preview
and accept flow.

Two URL families:

  - Admin (`/<org_id>/enrollments/...`) — gated by
    `can_manage_members`. Mirrors the shape of `manager.py` /
    `org_project.py`.
  - Token / authed-only (`enrollments/accept/`,
    `enrollments/invite/<token>/`) — no `org_id`; the token is the
    authority for preview reads and the `request.user` for accept
    writes.

Order matters in `urls/__init__.py`: the token / authed-only routes
must be registered before the org-id patterns so the URL resolver
doesn't try to interpret bare segments as `org_id`.
"""

from django.urls import path

from apps.organizations.views import (
    AcceptEnrollmentInviteView,
    EnrollmentBulkInviteView,
    EnrollmentDetailView,
    EnrollmentInvitePreviewView,
    EnrollmentInviteView,
    EnrollmentListView,
    EnrollmentResendInviteView,
    InviteProjectDetailView,
    InviteProjectListView,
)


# Public / authed-only (no org_id). Listed first so the resolver
# doesn't match `enrollments` as `<uuid:org_id>`. `accept/` precedes
# the `<str:token>/` preview so Django's resolver doesn't greedily
# swallow the literal `accept`.
public_urls = [
    path(
        'enrollments/accept/',
        AcceptEnrollmentInviteView.as_view(),
        name='organization-enrollments-accept',
    ),
    path(
        'enrollments/invite/<str:token>/',
        EnrollmentInvitePreviewView.as_view(),
        name='organization-enrollment-invite-preview',
    ),
]


# Admin (org-scoped).
admin_urls = [
    path(
        '<uuid:org_id>/enrollments/',
        EnrollmentListView.as_view(),
        name='organization-enrollments-list',
    ),
    path(
        '<uuid:org_id>/enrollments/invite/',
        EnrollmentInviteView.as_view(),
        name='organization-enrollments-invite',
    ),
    path(
        '<uuid:org_id>/enrollments/bulk-invite/',
        EnrollmentBulkInviteView.as_view(),
        name='organization-enrollments-bulk-invite',
    ),
    path(
        '<uuid:org_id>/enrollments/<uuid:enrollment_id>/',
        EnrollmentDetailView.as_view(),
        name='organization-enrollment-detail',
    ),
    path(
        '<uuid:org_id>/enrollments/<uuid:enrollment_id>/resend/',
        EnrollmentResendInviteView.as_view(),
        name='organization-enrollment-resend',
    ),
    path(
        '<uuid:org_id>/enrollments/<uuid:enrollment_id>/projects/',
        InviteProjectListView.as_view(),
        name='organization-enrollment-projects',
    ),
    path(
        '<uuid:org_id>/enrollments/<uuid:enrollment_id>/projects/<uuid:project_id>/',
        InviteProjectDetailView.as_view(),
        name='organization-enrollment-project-detail',
    ),
]


urlpatterns = [*public_urls, *admin_urls]
