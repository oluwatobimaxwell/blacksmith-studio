from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.flow.services import FlowUrgent
from apps.sprints.flow.views.flow_ticket_view import FlowTicketView
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.sprints.views.sprint import _actor_from_request


class FlowUrgentView(FlowTicketView):
    """`POST /flow/tickets/{task_id}/urgent/` marks the ticket urgent; `DELETE` clears it. Sprint managers only."""

    @extend_schema(request=None, responses={204: None}, operation_id='flow_ticket_urgent')
    def post(self, request: Request, task_id) -> Response:
        task = self.ticket(request, task_id)
        MutationAttempt.run(lambda: FlowUrgent().mark(actor=_actor_from_request(request), task=task))
        return Response(status=204)

    @extend_schema(responses={204: None}, operation_id='flow_ticket_not_urgent')
    def delete(self, request: Request, task_id) -> Response:
        task = self.ticket(request, task_id)
        MutationAttempt.run(lambda: FlowUrgent().clear(actor=_actor_from_request(request), task=task))
        return Response(status=204)
