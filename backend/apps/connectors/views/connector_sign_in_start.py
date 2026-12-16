"""`POST /api/organizations/<org_id>/connectors/sign-in/`: add a connector its members sign in to, starting with
the admin's own sign-in."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import Organization
from apps.organizations.permissions import CanManageOrgSettingsPermission

from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.serializers import ConnectorSignInLinkSerializer, ConnectorSignInStartSerializer
from apps.connectors.services import ConnectorSignIn

__all__ = ['ConnectorSignInStartView']


class ConnectorSignInStartView(APIView):
    permission_classes = [IsAuthenticated, CanManageOrgSettingsPermission]

    @extend_schema(request=ConnectorSignInStartSerializer, responses={200: ConnectorSignInLinkSerializer})
    def post(self, request, org_id):
        organization = get_object_or_404(Organization.objects.active(), pk=org_id)
        given = ConnectorSignInStartSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        data = given.validated_data
        sign_in = ConnectorSignIn()
        if data.get('catalogue_key'):
            link = sign_in.start_add_from_catalogue(
                organization=organization, actor=request.user, key=data['catalogue_key'], return_to=data['return_to'],
            )
        elif data.get('name') and data.get('url'):
            link = sign_in.start_add(organization=organization, actor=request.user, name=data['name'], url=data['url'], return_to=data['return_to'])
        else:
            raise ConnectorRefused('Choose a service, or give a name and an address.')
        return Response({'authorize_url': link})
