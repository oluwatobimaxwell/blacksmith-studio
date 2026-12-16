"""Enrollment endpoints — single + bulk invite, list, revoke, accept.

Authorization:
  list / invite / bulk-invite / revoke / resend
      → `CanManageMembersPermission` (Owner / Admin / Instructor)
  accept
      → authenticated; no org membership yet

Billing-only managers don't appear in the classroom roster flow — they
manage money, not students. Enrollment writes go through
`EnrollmentService` so its rules and signals stay one chokepoint.
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Enrollment
from apps.organizations.permissions import CanManageMembersPermission
from apps.organizations.serializers import (
    AcceptEnrollmentInviteSerializer,
    BulkInviteEnrollmentSerializer,
    EnrollmentInvitePreviewSerializer,
    EnrollmentSerializer,
    InviteEnrollmentSerializer,
)
from apps.organizations.services import (
    AlreadyEnrolled,
    BulkEnrollCSVError,
    EnrollmentInvitationError,
    EnrollmentService,
    EnrollmentTokenExpired,
    EnrollmentTokenInvalid,
)


class EnrollmentListView(APIView):
    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={200: EnrollmentSerializer(many=True)})
    def get(self, request, org_id):
        enrollments = Enrollment.objects.filter(
            organization_id=org_id,
        ).prefetch_related('invited_projects__project').order_by('-created_at')
        return Response(EnrollmentSerializer(enrollments, many=True).data)


class EnrollmentInviteView(APIView):
    """Who may invite depends on what the invite is for. A plain
    workspace invite is the members-management act it always was; an
    invite *for a project* is a roster act on that project, so it asks
    for `can_manage_project` — the project's owner included — rather
    than workspace-wide member management."""

    permission_classes = [IsAuthenticated]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        request=InviteEnrollmentSerializer,
        responses={201: EnrollmentSerializer},
    )
    def post(self, request, org_id):
        body = InviteEnrollmentSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        from apps.organizations.models import Organization
        org = get_object_or_404(Organization, pk=org_id)
        project = None
        project_id = body.validated_data.get('project_id')
        if project_id:
            # Scoped to this org — an invite must not be able to seat
            # someone on a project the caller's org does not hold.
            from apps.projects.access import ProjectAccess
            from apps.projects.models import Project

            project = Project.objects.filter(
                pk=project_id, organization=org,
            ).first()
            if project is None:
                return Response(
                    {'project_id': 'No such project in this organization.'},
                    status=400,
                )
            ProjectAccess.require_can_manage_project(
                request.user, project,
                message=(
                    'Only someone who manages this project can invite '
                    'members to it.'
                ),
            )
        else:
            from utils.capabilities import Capabilities

            if not Capabilities.for_user(request.user).allows(
                'can_manage_members', organization=org,
            ):
                raise PermissionDenied(
                    'Only owners, admins, and instructors can manage '
                    'members.',
                )
        from apps.projects.services.project_membership_service import (
            AlreadyMember,
            MembershipError,
        )

        try:
            enrollment = EnrollmentService().enroll(
                org,
                email=body.validated_data['email'],
                invited_by=request.user,
                project=project,
                role=body.validated_data.get('role', ''),
            )
        except AlreadyEnrolled as exc:
            return Response(
                {'detail': str(exc), 'code': 'already_enrolled'}, status=409,
            )
        except AlreadyMember as exc:
            return Response(
                {'detail': str(exc), 'code': 'already_member'}, status=409,
            )
        except MembershipError as exc:
            return Response(
                {'detail': str(exc), 'code': 'membership_error'}, status=400,
            )
        return Response(EnrollmentSerializer(enrollment).data, status=201)


class EnrollmentBulkInviteView(APIView):
    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(
        request=BulkInviteEnrollmentSerializer,
        responses={201: EnrollmentSerializer(many=True)},
    )
    def post(self, request, org_id):
        body = BulkInviteEnrollmentSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        from apps.organizations.models import Organization
        org = get_object_or_404(Organization, pk=org_id)
        try:
            enrollments = EnrollmentService().bulk_enroll_csv(
                org,
                body.validated_data['file'],
                invited_by=request.user,
            )
        except BulkEnrollCSVError as exc:
            return Response({'detail': str(exc), 'code': 'bulk_csv_error'}, status=400)
        return Response(EnrollmentSerializer(enrollments, many=True).data, status=201)


class EnrollmentDetailView(APIView):
    """Revoke + resend live on the same prefix — DELETE for revoke,
    POST to /resend/ for resend (sibling view)."""
    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={204: None})
    def delete(self, request, org_id, enrollment_id):
        enrollment = get_object_or_404(
            Enrollment.objects.select_related('organization', 'user'), pk=enrollment_id, organization_id=org_id,
        )
        EnrollmentService().revoke(enrollment)
        return Response(status=204)


class EnrollmentResendInviteView(APIView):
    permission_classes = [IsAuthenticated, CanManageMembersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        summary='Resend an enrollment invite',
        request=None,
        responses={200: EnrollmentSerializer},
    )
    def post(self, request, org_id, enrollment_id):
        enrollment = get_object_or_404(
            Enrollment, pk=enrollment_id, organization_id=org_id,
        )
        try:
            enrollment = EnrollmentService().resend(enrollment)
        except EnrollmentInvitationError as exc:
            return Response({'detail': str(exc), 'code': 'invite_not_pending'}, status=400)
        return Response(EnrollmentSerializer(enrollment).data)


class EnrollmentInvitePreviewView(APIView):
    """Public read of an enrollment invite by token — drives the
    accept page's consent screen. No auth required so a fresh invitee
    can see which organisation is enrolling them before creating an
    account. Reuses `EnrollmentSerializer` (which now carries
    `organization_name` / `_slug`) so the FE has one shape for both
    admin and invitee-facing reads.
    """

    # Nobody's identity is read, so a stale sign-in in the browser (a
    # token for a user since deleted) can't turn the link away.
    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(responses={200: EnrollmentInvitePreviewSerializer})
    def get(self, request, token):
        enrollment = (
            Enrollment.objects
            .select_related('organization')
            .filter(invite_token=token)
            .first()
        )
        if enrollment is None:
            return Response(
                {'detail': 'Unknown invite token.', 'code': 'invite_invalid'},
                status=404,
            )
        return Response(EnrollmentInvitePreviewSerializer(enrollment).data)


class AcceptEnrollmentInviteView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=AcceptEnrollmentInviteSerializer,
        responses={200: EnrollmentSerializer},
    )
    def post(self, request):
        body = AcceptEnrollmentInviteSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            enrollment = EnrollmentService().accept(
                body.validated_data['token'], request.user,
            )
        except EnrollmentTokenInvalid as exc:
            return Response({'detail': str(exc), 'code': 'invite_invalid'}, status=400)
        except EnrollmentTokenExpired as exc:
            return Response({'detail': str(exc), 'code': 'invite_expired'}, status=410)
        return Response(EnrollmentSerializer(enrollment).data)
