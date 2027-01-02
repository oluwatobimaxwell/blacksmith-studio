from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.flow.services.stage_queue import StageQueue
from apps.sprints.flow.views.flow_ticket_view import FlowTicketView
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.sprints.views.sprint import _actor_from_request


class FlowQueueView(FlowTicketView):
    """`DELETE /flow/tickets/{task_id}/queue/` stops the ticket waiting for room in a stage. Whoever asked for the
    move, or somebody who manages the project's sprints."""

    @extend_schema(responses={204: None}, operation_id='flow_ticket_stop_waiting')
    def delete(self, request: Request, task_id) -> Response:
        task = self.ticket(request, task_id)
        MutationAttempt.run(lambda: StageQueue.cancel(task, actor=_actor_from_request(request)))
        return Response(status=204)
