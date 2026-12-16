"""A workspace's disciplines: `GET|POST /organizations/<org>/disciplines/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.permissions import CanManageMembersPermission, CanManageOrgSettingsPermission
from apps.organizations.serializers.discipline import DisciplineCreateSerializer, DisciplineSettingsSerializer
from apps.organizations.services.disciplines import CustomDisciplines, DisciplineSettings

__all__ = ['DisciplineListView']


class DisciplineListView(APIView):
    """Every discipline the workspace has, hidden ones included, read by whoever manages its members or its settings; making
    a new one is for those who manage its settings."""

    organization_url_kwarg = 'org_id'

    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAuthenticated(), (CanManageMembersPermission | CanManageOrgSettingsPermission)()]
        return [IsAuthenticated(), CanManageOrgSettingsPermission()]

    @extend_schema(responses={200: DisciplineSettingsSerializer(many=True)})
    def get(self, request, org_id):
        return Response(DisciplineSettingsSerializer(DisciplineSettings().rows(org_id), many=True).data)

    @extend_schema(request=DisciplineCreateSerializer, responses={201: DisciplineSettingsSerializer})
    def post(self, request, org_id):
        body = DisciplineCreateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        discipline = CustomDisciplines().create(organization_id=org_id, **body.validated_data)
        row = DisciplineSettings().row(org_id, discipline.key)
        return Response(DisciplineSettingsSerializer(row).data, status=status.HTTP_201_CREATED)
