from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.flow.serializers import FlowActionRunSerializer
from apps.sprints.flow.views.flow_ticket_view import FlowTicketView


class FlowLifecycleView(FlowTicketView):
    """`GET /flow/tickets/{task_id}/lifecycle/`: every stage action run for the ticket, oldest first. Anyone on the
    project. New runs arrive live on the sprint channel (`flow_step`, `flow_action`)."""

    @extend_schema(responses={200: FlowActionRunSerializer(many=True)}, operation_id='flow_ticket_lifecycle')
    def get(self, request: Request, task_id) -> Response:
        task = self.ticket(request, task_id)
        runs = task.flow_action_runs.select_related('chat')
        return Response(FlowActionRunSerializer(runs, many=True, context={'viewer': request.user}).data)
