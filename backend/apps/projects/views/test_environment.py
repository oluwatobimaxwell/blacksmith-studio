from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.projects.serializers import TestEnvironmentSerializer
from apps.projects.services import FrameCheck

__all__ = ['ProjectTestEnvironmentView']


class ProjectTestEnvironmentView(APIView):
    """`/api/projects/{project_id}/test-environment/`: where design review looks, and whether it can be framed."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={200: TestEnvironmentSerializer})
    def get(self, request: Request, project_id: str) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        url = project.test_environment_url
        return Response(TestEnvironmentSerializer({'url': url, 'frame': FrameCheck().verdict(url).value}).data)
