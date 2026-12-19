"""`POST /api/apps/<date>/tools/call/`: an app's screen calling one of its own tools, as the person using it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.studio_apps.agent_tools import AppToolGateway
from apps.studio_apps.models import ToolCaller
from apps.studio_apps.permissions import AppCallerPermission
from apps.studio_apps.serializers.api import AppToolCallSerializer
from apps.studio_apps.views.api.app_api_view import AppApiView

__all__ = ['AppToolCallView']


@extend_schema(exclude=True)
class AppToolCallView(AppApiView, APIView):
    """Only a tool its manifest lets screens call; the answer is the tool's MCP result, as the agent gets it."""

    #: Whatever its grant: the backend reaches the workspace's data only through Studio's API, which checks it.
    permission_classes = [AppCallerPermission]
    #: `AppToolGateway` keeps the call, as it does the agent's.
    audit_action = None

    def post(self, request, **kwargs) -> Response:
        asked = AppToolCallSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        gateway = AppToolGateway(self.caller, by=ToolCaller.SCREEN)
        return Response(gateway.call(asked.validated_data['name'], asked.validated_data['arguments']))
