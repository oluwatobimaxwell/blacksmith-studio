from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.sprints.flow.serializers import FlowTicketMoveSerializer
from apps.sprints.flow.services.moves import FlowTicketMoves
from apps.sprints.models import ProjectSession, Task


class FlowChatMovesView(APIView):
    """`GET /flow/chats/{session_id}/moves/`: the moves of the Flow tickets the chat works, oldest first, each with
    the stage actions it set off: what the chat shows of their life between its turns. The chat's person only."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: FlowTicketMoveSerializer(many=True)}, operation_id='flow_chat_moves')
    def get(self, request: Request, session_id) -> Response:
        chat = ProjectSession.objects.filter(pk=session_id, user=request.user, deleted_at__isnull=True).first()
        if chat is None:
            raise NotFound('No such chat.')
        moves = FlowTicketMoves().of(Task.objects.filter(sessions_worked_in__session=chat))
        return Response(FlowTicketMoveSerializer(moves, many=True, context={'viewer': request.user}).data)
