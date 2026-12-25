from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.flow.serializers import FlowDraftInputSerializer
from apps.sprints.flow.services.drafts import FlowDraftWriter
from apps.sprints.flow.views.flow_ticket_view import FlowTicketView
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.sprints.views.sprint import _actor_from_request


class FlowDraftView(FlowTicketView):
    """`PUT /flow/tickets/{task_id}/drafts/{part}/` writes the ticket's intent or spec, by its owner or whoever manages
    the project."""

    @extend_schema(request=FlowDraftInputSerializer, responses={204: None}, operation_id='flow_ticket_draft_write')
    def put(self, request: Request, task_id, part: str) -> Response:
        task = self.ticket(request, task_id)
        given = FlowDraftInputSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        MutationAttempt.run(
            lambda: FlowDraftWriter().write(
                actor=_actor_from_request(request), task=task, part=part, text=given.validated_data['text']
            )
        )
        return Response(status=204)
