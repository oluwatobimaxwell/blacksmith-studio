"""`/api/organizations/<org_id>/apps/builds/`: GET, the workspace's apps being built in Studio and not yet published,
for its owners and admins; POST, a new one made in a project, with a code chat there building it."""

from __future__ import annotations

from django.db.models import Exists, OuterRef
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from apps.sprints.serializers import ProjectSessionSerializer
from apps.studio_apps.builds.app_build_chat import AppBuildChat
from apps.studio_apps.models import App, AppSource
from apps.studio_apps.serializers import AppBuildSerializer, AppBuildStartSerializer
from apps.studio_apps.services.developer_workspaces import DeveloperWorkspaces
from apps.studio_apps.views.app_build_view import AppBuildView

__all__ = ['AppBuildListView']


class AppBuildListView(AppBuildView):
    @extend_schema(responses={200: AppBuildSerializer(many=True)})
    def get(self, request, org_id):
        workspace = self.workspace()
        if not DeveloperWorkspaces(request.user).manages(workspace):
            raise PermissionDenied('Only owners and admins can see the apps being built.')
        apps = (
            App.objects.filter(publisher=workspace, made_in__isnull=False, versions__isnull=True)
            .annotate(has_code=Exists(AppSource.objects.filter(app=OuterRef('pk'))))
            .select_related('made_in')
            .order_by('name')
        )
        return Response(AppBuildSerializer(apps, many=True).data)

    @extend_schema(request=AppBuildStartSerializer, responses={201: ProjectSessionSerializer})
    def post(self, request, org_id):
        given = AppBuildStartSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        asked = given.validated_data
        session = AppBuildChat().start(
            request.user, self.project_in(asked['project']), name=asked['name'], key=asked['key'], brief=asked['brief']
        )
        return Response(ProjectSessionSerializer(session).data, status=201)
