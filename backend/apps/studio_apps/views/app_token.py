"""`POST /api/projects/<project_id>/apps/<installation_id>/token/`: a token for an app's screen to call Studio's API
with, acting for the person using it in this project."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.projects.access import ProjectAccess

from apps.studio_apps.serializers import AppTokenRequestSerializer, AppTokenSerializer
from apps.studio_apps.tokens import AppTokenIssuer
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['AppTokenView']


class AppTokenView(AppRefusalView):
    """Anyone on the project, for an app on for it. Studio holds the token and makes the screen's calls with it, so
    the screen never sees it."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=AppTokenRequestSerializer, responses={200: AppTokenSerializer})
    def post(self, request, project_id, installation_id):
        given = AppTokenRequestSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        token, expires_at = AppTokenIssuer().for_person(
            user=request.user,
            project=ProjectAccess.require_project(request.user, project_id),
            installation_id=str(installation_id),
            read_only=given.validated_data['read_only'],
        )
        return Response(AppTokenSerializer({'token': token, 'expires_at': expires_at}).data)
