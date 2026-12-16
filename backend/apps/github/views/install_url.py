"""Where to install the Blacksmith App for one project."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.github.serializers import GithubInstallUrlSerializer
from apps.github.services import app_install_url

__all__ = ['GithubProjectInstallUrlView']


class GithubProjectInstallUrlView(APIView):
    """The install link for this deployment's App, carrying the project as
    `state` so the install comes back tied to it. Built here, from
    `GITHUB_APP_SLUG`, so no client can address a different App."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        operation_id='github_project_install_url_retrieve',
        summary="Where to install the GitHub App for a project",
        responses={200: GithubInstallUrlSerializer},
    )
    def get(self, request: Request, project_id) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        return Response(GithubInstallUrlSerializer({'install_url': app_install_url(state=str(project.pk))}).data)
