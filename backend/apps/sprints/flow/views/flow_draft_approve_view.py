from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.flow.services.drafts import FlowDraftApproval
from apps.sprints.flow.views.flow_ticket_view import FlowTicketView
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.sprints.views.sprint import _actor_from_request


class FlowDraftApproveView(FlowTicketView):
    """`POST /flow/tickets/{task_id}/drafts/{part}/approve/` approves the ticket's intent or spec, by its owner or whoever
    manages the project; with "move on when approved" on, the ticket moves to its next stage."""

    @extend_schema(request=None, responses={204: None}, operation_id='flow_ticket_draft_approve')
    def post(self, request: Request, task_id, part: str) -> Response:
        task = self.ticket(request, task_id)
        MutationAttempt.run(
            lambda: FlowDraftApproval().approve(actor=_actor_from_request(request), task=task, part=part)
        )
        return Response(status=204)
