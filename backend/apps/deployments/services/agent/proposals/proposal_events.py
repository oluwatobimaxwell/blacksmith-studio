"""`ProposalEvents` — an agent's proposal as its card shows it, sent to its chat when it is made or answered."""

from __future__ import annotations

from apps.realtime_v2.bus import RealtimeBus
from apps.sprints.utils.subject_ids import live_ids

from apps.deployments.models import AgentProposal
from apps.deployments.serializers.agent_proposal import AgentProposalSerializer

__all__ = ['ProposalEvents']


class ProposalEvents:
    @classmethod
    def changed(cls, ids) -> None:
        for proposal in AgentProposal.objects.filter(pk__in=ids):
            cls.publish(proposal)

    @staticmethod
    def publish(proposal: AgentProposal) -> None:
        RealtimeBus.agent_proposal.publish(proposal.project_id, 'changed', **live_ids(proposal), proposal=AgentProposalSerializer(proposal).data)
