"""`GET /api/projects/<project_id>/apps/`: the outside apps on for a project, whose tabs the studio adds."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.studio_apps.models import AppInstallation
from apps.studio_apps.serializers import ProjectAppSerializer

__all__ = ['ProjectAppListView']


class ProjectAppListView(APIView):
    """Anyone on the project. Built-ins are left out: the studio knows them already."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: ProjectAppSerializer(many=True)})
    def get(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        installations = AppInstallation.objects.on_for(project).select_related(
            'app', 'version__app__developer', 'version__app__dev_chat'
        )
        return Response(ProjectAppSerializer(installations, many=True, context={'request': request}).data)
