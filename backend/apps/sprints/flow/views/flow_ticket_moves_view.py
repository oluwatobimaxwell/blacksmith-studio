from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.flow.serializers import FlowTicketMoveSerializer
from apps.sprints.flow.services.moves import FlowTicketMoves
from apps.sprints.flow.views.flow_ticket_view import FlowTicketView


class FlowTicketMovesView(FlowTicketView):
    """`GET /flow/tickets/{task_id}/moves/`: the ticket's moves, oldest first, each with the stage actions it set off.
    Anyone on the project. New ones arrive live on the sprint channel (`flow_step`, `flow_action`)."""

    @extend_schema(responses={200: FlowTicketMoveSerializer(many=True)}, operation_id='flow_ticket_moves')
    def get(self, request: Request, task_id) -> Response:
        moves = FlowTicketMoves().of([self.ticket(request, task_id)])
        return Response(FlowTicketMoveSerializer(moves, many=True, context={'viewer': request.user}).data)
