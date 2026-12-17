"""Manager invitation + CRUD endpoints.

Authorization by view:
  list                         — any manager (`IsOrgManager`)
  invite / resend / revoke     — `can_manage_managers` (Owner / Admin)
  change role (PATCH detail)   — Owner or Admin (`IsOrgOwner`)
  accept                       — authenticated; no org membership yet
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import OrganizationManager
from apps.organizations.permissions import (
    CanManageManagersPermission,
    IsOrgManager,
    IsOrgOwner,
)
from apps.organizations.serializers import (
    AcceptManagerInviteSerializer,
    InviteManagerSerializer,
    OrganizationManagerSerializer,
    UpdateManagerRoleSerializer,
)
from apps.organizations.services import (
    InviteTokenExpired,
    InviteTokenInvalid,
    LastOwnerProtected,
    ManagerInvitationError,
    ManagerInvitationService,
    ManagerSoftCapReached,
    OwnerProtected,
)


class ManagerListView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManager]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={200: OrganizationManagerSerializer(many=True)})
    def get(self, request, org_id):
        managers = OrganizationManager.objects.filter(
            organization_id=org_id,
        ).order_by('-created_at')
        return Response(OrganizationManagerSerializer(managers, many=True).data)


class ManagerInviteView(APIView):
    permission_classes = [IsAuthenticated, CanManageManagersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        request=InviteManagerSerializer,
        responses={201: OrganizationManagerSerializer},
    )
    def post(self, request, org_id):
        body = InviteManagerSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        from apps.organizations.models import Organization
        org = get_object_or_404(Organization, pk=org_id)
        try:
            manager = ManagerInvitationService().invite(
                org,
                email=body.validated_data['email'],
                role=body.validated_data['role'],
                invited_by=request.user,
            )
        except ManagerSoftCapReached as exc:
            return Response({'detail': exc.said, 'code': 'soft_cap_reached'}, status=400)
        return Response(OrganizationManagerSerializer(manager).data, status=201)


class ManagerDetailView(APIView):
    organization_url_kwarg = 'org_id'

    def get_permissions(self):
        # Owner or Admin for role changes; `can_manage_managers` for revoke.
        if self.request.method == 'PATCH':
            return [IsAuthenticated(), IsOrgOwner()]
        return [IsAuthenticated(), CanManageManagersPermission()]

    @extend_schema(
        request=UpdateManagerRoleSerializer,
        responses={200: OrganizationManagerSerializer},
    )
    def patch(self, request, org_id, manager_id):
        manager = get_object_or_404(
            OrganizationManager, pk=manager_id, organization_id=org_id,
        )
        body = UpdateManagerRoleSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            manager = ManagerInvitationService().change_role(
                manager, body.validated_data['role'],
            )
        except LastOwnerProtected as exc:
            return Response({'detail': exc.said, 'code': 'last_owner_protected'}, status=400)
        return Response(OrganizationManagerSerializer(manager).data)

    @extend_schema(responses={204: None})
    def delete(self, request, org_id, manager_id):
        manager = get_object_or_404(
            OrganizationManager, pk=manager_id, organization_id=org_id,
        )
        try:
            ManagerInvitationService().revoke(manager)
        except OwnerProtected as exc:
            return Response({'detail': exc.said, 'code': 'owner_protected'}, status=400)
        except LastOwnerProtected as exc:
            return Response({'detail': exc.said, 'code': 'last_owner_protected'}, status=400)
        return Response(status=204)


class ManagerResendInviteView(APIView):
    permission_classes = [IsAuthenticated, CanManageManagersPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        summary='Resend a manager invite',
        request=None,
        responses={200: OrganizationManagerSerializer},
    )
    def post(self, request, org_id, manager_id):
        manager = get_object_or_404(
            OrganizationManager, pk=manager_id, organization_id=org_id,
        )
        try:
            manager = ManagerInvitationService().resend(manager)
        except ManagerInvitationError as exc:
            return Response({'detail': exc.said, 'code': 'invite_not_pending'}, status=400)
        return Response(OrganizationManagerSerializer(manager).data)


class AcceptManagerInviteView(APIView):
    """No org gating — the user accepting the invite isn't a manager
    yet by definition. Just needs to be authenticated."""
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=AcceptManagerInviteSerializer,
        responses={200: OrganizationManagerSerializer},
    )
    def post(self, request):
        body = AcceptManagerInviteSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            manager = ManagerInvitationService().accept(
                body.validated_data['token'], request.user,
            )
        except InviteTokenInvalid as exc:
            return Response({'detail': exc.said, 'code': 'invite_invalid'}, status=400)
        except InviteTokenExpired as exc:
            return Response({'detail': exc.said, 'code': 'invite_expired'}, status=410)
        return Response(OrganizationManagerSerializer(manager).data)
