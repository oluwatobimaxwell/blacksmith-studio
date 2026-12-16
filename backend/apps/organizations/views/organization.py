"""Organization (academy) CRUD.

`GET /api/organizations/`  — list academies the caller manages.
`POST /api/organizations/` — create a new academy; caller becomes the
                              founding Owner.
`GET /api/organizations/{id}/`  — detail (manager-only).
`PATCH /api/organizations/{id}/` — rename / change billing email
                                    (Owner / Admin only).
"""

from __future__ import annotations


from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.enums import ManagerStatus
from apps.organizations.models import Organization

from apps.organizations.permissions import (
    CanManageOrgDangerPermission,
    CanManageOrgSettingsPermission,
    IsOrgManager,
)
from apps.organizations.serializers import (
    CreateOrganizationSerializer,
    OrganizationSerializer,
    UpdateOrganizationSerializer,
)
from apps.organizations.services import (
    CannotArchiveDefaultOrganization,
    OrganizationService,
)


class OrganizationListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: OrganizationSerializer(many=True)})
    def get(self, request):
        # Every workspace the caller is an active manager of, in
        # creation order. Archived workspaces drop off; support flips
        # `archived_at` back via the service if needed.
        orgs = Organization.objects.filter(
            managers__user=request.user,
            managers__status=ManagerStatus.ACTIVE,
            archived_at__isnull=True,
        ).distinct().order_by('created_at')
        return Response(OrganizationSerializer(orgs, many=True).data)

    @extend_schema(
        request=CreateOrganizationSerializer,
        responses={201: OrganizationSerializer},
    )
    def post(self, request):
        body = CreateOrganizationSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        org = OrganizationService().create_workspace(
            owner=request.user,
            kind=body.validated_data['kind'],
            name=body.validated_data['name'],
            billing_email=body.validated_data['billing_email'],
        )
        # Starter budgets + low-balance alert the owner can tune later.
        from apps.billing.services import BillingDefaultsService

        BillingDefaultsService().seed_for_organization(org, created_by=request.user)
        return Response(OrganizationSerializer(org).data, status=201)


class OrganizationDetailView(APIView):
    organization_url_kwarg = 'org_id'

    def get_permissions(self):
        # Read needs any manager role; write narrows to `can_manage_org_settings`.
        if self.request.method in ('PATCH', 'PUT', 'DELETE'):
            return [IsAuthenticated(), CanManageOrgSettingsPermission()]
        return [IsAuthenticated(), IsOrgManager()]

    @extend_schema(responses={200: OrganizationSerializer})
    def get(self, request, org_id):
        # 404 on archived orgs — reads should not leak them. Support
        # tooling can still fetch via the admin without going through
        # the API.
        org = get_object_or_404(Organization.objects.active(), pk=org_id)
        return Response(OrganizationSerializer(org).data)

    @extend_schema(
        request=UpdateOrganizationSerializer,
        responses={200: OrganizationSerializer},
    )
    def patch(self, request, org_id):
        org = get_object_or_404(Organization.objects.active(), pk=org_id)
        body = UpdateOrganizationSerializer(data=request.data, partial=True)
        body.is_valid(raise_exception=True)
        for field in (
            'name', 'billing_email', 'timezone', 'interview_required',
        ):
            if field in body.validated_data:
                setattr(org, field, body.validated_data[field])
        org.save()
        return Response(OrganizationSerializer(org).data)


class OrganizationArchiveView(APIView):
    """`POST /api/organizations/{org_id}/archive/` — Owner-only soft
    archive. Hides the academy from the picker; downstream rows are
    preserved for audit. There is no UI unarchive — that's a support
    operation."""

    permission_classes = [IsAuthenticated, CanManageOrgDangerPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        summary='Archive an organization',
        request=None,
        responses={200: OrganizationSerializer},
    )
    def post(self, request, org_id):
        org = get_object_or_404(Organization, pk=org_id)
        try:
            org = OrganizationService().archive(org)
        except CannotArchiveDefaultOrganization as exc:
            return Response(
                {'detail': str(exc), 'code': 'default_org_protected'},
                status=400,
            )
        return Response(OrganizationSerializer(org).data)
