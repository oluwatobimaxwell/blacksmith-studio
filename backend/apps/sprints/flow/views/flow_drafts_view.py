from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.flow.serializers import FlowDraftSerializer
from apps.sprints.flow.services.drafts import FlowDraftReading
from apps.sprints.flow.views.flow_ticket_view import FlowTicketView


class FlowDraftsView(FlowTicketView):
    """`GET /flow/tickets/{task_id}/drafts/` reads the ticket's intent and spec, in the order they are drafted."""

    @extend_schema(responses=FlowDraftSerializer(many=True), operation_id='flow_ticket_drafts')
    def get(self, request: Request, task_id) -> Response:
        task = self.ticket(request, task_id)
        return Response(FlowDraftSerializer(FlowDraftReading().of(task), many=True).data)
