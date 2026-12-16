from __future__ import annotations

from rest_framework import serializers

from apps.deployments.models import AgentProposal
from apps.deployments.serializers.agent_proposal_change import AgentProposalChangeSerializer

__all__ = ['AgentProposalSerializer']


class AgentProposalSerializer(serializers.ModelSerializer):
    """What its card shows: each change by its summary, never the ids it was resolved to."""

    changes = serializers.SerializerMethodField()
    run_id = serializers.UUIDField(read_only=True, allow_null=True)
    deployment_id = serializers.UUIDField(read_only=True, allow_null=True)

    class Meta:
        model = AgentProposal
        fields = ['id', 'run_id', 'title', 'why', 'changes', 'state', 'result', 'deployment_id', 'created_at', 'decided_at']
        read_only_fields = fields

    def get_changes(self, proposal: AgentProposal) -> list[dict]:
        return AgentProposalChangeSerializer([{'kind': each.get('kind', ''), 'summary': each.get('summary', '')} for each in proposal.changes], many=True).data
