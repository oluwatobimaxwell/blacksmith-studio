"""`POST /api/apps/<date>/ai/messages/`: an app asking Studio's AI gateway for a model call, as the person using it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.studio_apps.models import AppAuditAction
from apps.studio_apps.permissions import AppCallerPermission
from apps.studio_apps.serializers.api import AppAiAnswerSerializer, AppAiAskSerializer
from apps.studio_apps.services.app_ai_gateway import AppAiGateway
from apps.studio_apps.views.api.app_api_view import AppApiView

__all__ = ['AppAiMessagesView']


@extend_schema(exclude=True)
class AppAiMessagesView(AppApiView, APIView):
    """Studio's model answers; the workspace pays, and an out-of-credits workspace gets the same 402 a chat does."""

    permission_classes = [AppCallerPermission]
    audit_action = AppAuditAction.AI_CALL

    def post(self, request, **kwargs) -> Response:
        asked = AppAiAskSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        answer = AppAiGateway(self.caller).ask(**asked.validated_data)
        return Response(AppAiAnswerSerializer(answer).data)

    def audit_details(self, request, response) -> dict[str, int]:
        """How much it asked of the model, never what."""
        data = response.data if response.status_code == 200 else {}
        return {key: data[key] for key in ('input_tokens', 'output_tokens') if key in data}
