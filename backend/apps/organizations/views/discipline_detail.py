"""One of a workspace's disciplines: `PATCH|DELETE /organizations/<org>/disciplines/<key>/`."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.models import CustomDiscipline
from apps.organizations.permissions import CanManageOrgSettingsPermission
from apps.organizations.serializers.discipline import DisciplineSettingsSerializer, DisciplineUpdateSerializer
from apps.organizations.services.disciplines import CustomDisciplines, DisciplineEdits, DisciplineSettings

__all__ = ['DisciplineDetailView']


class DisciplineDetailView(APIView):
    """Changing a discipline (a custom one's name, description and focus, or hiding a built-in one), or deleting a custom
    one, whose holders are given the fallback discipline. Owners and admins; a refusal is a 400 saying why."""

    permission_classes = [IsAuthenticated, CanManageOrgSettingsPermission]
    organization_url_kwarg = 'org_id'

    @extend_schema(request=DisciplineUpdateSerializer, responses={200: DisciplineSettingsSerializer})
    def patch(self, request, org_id, key):
        body = DisciplineUpdateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        DisciplineEdits().change(organization_id=org_id, key=key, data=body.validated_data)
        return Response(DisciplineSettingsSerializer(DisciplineSettings().row(org_id, key)).data)

    @extend_schema(responses={204: None})
    def delete(self, request, org_id, key):
        CustomDisciplines().delete(get_object_or_404(CustomDiscipline, organization_id=org_id, key=key))
        return Response(status=status.HTTP_204_NO_CONTENT)
