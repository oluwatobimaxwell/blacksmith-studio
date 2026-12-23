from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.flow.serializers import FlowBlockInputSerializer
from apps.sprints.flow.services import FlowBlock
from apps.sprints.flow.views.flow_ticket_view import FlowTicketView
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.sprints.views.sprint import _actor_from_request


class FlowBlockView(FlowTicketView):
    """`POST /flow/tickets/{task_id}/block/` marks the ticket blocked, with what blocks it; `DELETE` clears it."""

    @extend_schema(request=FlowBlockInputSerializer, responses={204: None}, operation_id='flow_ticket_block')
    def post(self, request: Request, task_id) -> Response:
        body = FlowBlockInputSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        task = self.ticket(request, task_id)
        MutationAttempt.run(
            lambda: FlowBlock().block(
                actor=_actor_from_request(request), task=task, reason=body.validated_data['reason']
            )
        )
        return Response(status=204)

    @extend_schema(responses={204: None}, operation_id='flow_ticket_unblock')
    def delete(self, request: Request, task_id) -> Response:
        task = self.ticket(request, task_id)
        MutationAttempt.run(lambda: FlowBlock().unblock(actor=_actor_from_request(request), task=task))
        return Response(status=204)
