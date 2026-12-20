"""`POST /api/organizations/<org_id>/apps/builds/<app_id>/chats/`: a new code chat in a project on one of the
workspace's apps whose code Studio keeps, to build it further."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.sprints.serializers import ProjectSessionSerializer
from apps.studio_apps.builds.app_build_chat import AppBuildChat
from apps.studio_apps.serializers import AppBuildOpenSerializer
from apps.studio_apps.views.app_build_view import AppBuildView

__all__ = ['AppBuildChatView']


class AppBuildChatView(AppBuildView):
    @extend_schema(request=AppBuildOpenSerializer, responses={201: ProjectSessionSerializer})
    def post(self, request, org_id, app_id):
        given = AppBuildOpenSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        session = AppBuildChat().open(request.user, self.project_in(given.validated_data['project']), app_id)
        return Response(ProjectSessionSerializer(session).data, status=201)
