"""A workspace's dashboard over a date window, for the kind of workspace
it is. Each kind names its service, its serializer and who may read it."""

from __future__ import annotations

from django.http import Http404
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from utils.date_window import DateWindowParamsSerializer


class WorkspaceOverviewView(APIView):
    organization_url_kwarg = 'org_id'
    workspace_kind: str
    service_class: type
    serializer_class: type

    def get(self, request, org_id):
        from apps.organizations.models import Organization

        organization = get_object_or_404(Organization, pk=org_id)
        if organization.kind != self.workspace_kind:
            raise Http404
        window = DateWindowParamsSerializer(data=request.query_params)
        window.is_valid(raise_exception=True)
        overview = self.service_class().build(request.user, organization, **window.validated_data)
        return Response(self.serializer_class(overview).data)
