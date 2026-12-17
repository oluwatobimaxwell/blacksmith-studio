"""The changes the agent proposed in a ticket's or a chat's conversation, each made only once confirmed.

`GET  …/<id>/agent-proposals/`                      its proposals, newest first
`POST …/<id>/agent-proposals/<proposal_id>/confirm/` make every change
`POST …/<id>/agent-proposals/<proposal_id>/decline/`
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.deployments.errors import ProposalRefused
from apps.deployments.serializers import AgentProposalSerializer
from apps.deployments.services.agent import AgentProposals

from apps.sprints.services import TaskRunService
from apps.sprints.utils.subject_ids import runs_of

#: The newest a conversation lists.
LISTED = 30
NOBODY_WAITING = 'The agent is no longer waiting for this, so nothing was changed.'


class TaskAgentProposalsMixin:
    """For `TaskViewSet` and `ProjectSessionViewSet`. Whoever can open the chat sees its proposals; confirming checks
    that the person may make every change in it, as each change's own page would."""

    @extend_schema(responses={200: AgentProposalSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='agent-proposals', pagination_class=None, filter_backends=[])
    def agent_proposals(self, request: Request, pk: str | None = None) -> Response:
        return Response(AgentProposalSerializer(AgentProposals.of_chat(runs_of(self.get_object()))[:LISTED], many=True).data)

    @extend_schema(request=None, responses={200: AgentProposalSerializer})
    @action(detail=True, methods=['post'], url_path=r'agent-proposals/(?P<proposal_id>[^/.]+)/confirm')
    def confirm_agent_proposal(self, request: Request, pk: str | None = None, proposal_id: str | None = None) -> Response:
        subject, proposal = self._agent_proposal(proposal_id)
        if TaskRunService.live_run_for(subject) is None:
            AgentProposals().decline(proposal, request.user)
            raise ValidationError({'detail': NOBODY_WAITING})
        return self._answered(lambda: AgentProposals().confirm(proposal, request.user))

    @extend_schema(request=None, responses={200: AgentProposalSerializer})
    @action(detail=True, methods=['post'], url_path=r'agent-proposals/(?P<proposal_id>[^/.]+)/decline')
    def decline_agent_proposal(self, request: Request, pk: str | None = None, proposal_id: str | None = None) -> Response:
        _, proposal = self._agent_proposal(proposal_id)
        return self._answered(lambda: AgentProposals().decline(proposal, request.user))

    def _agent_proposal(self, proposal_id: str | None):
        subject = self.get_object()
        chat = runs_of(subject)
        AgentProposals.settle(chat)
        proposal = AgentProposals.find(chat, proposal_id or '')
        if proposal is None:
            raise NotFound('No such proposal.')
        return subject, proposal

    @staticmethod
    def _answered(answer) -> Response:
        try:
            proposal = answer()
        except ProposalRefused as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(AgentProposalSerializer(proposal).data)
