from __future__ import annotations

from rest_framework import serializers

__all__ = ['AgentProposalChangeSerializer']


class AgentProposalChangeSerializer(serializers.Serializer):
    kind = serializers.CharField()
    summary = serializers.CharField()
