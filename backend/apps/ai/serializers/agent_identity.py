"""Who an agent is, and nothing more: name, role and face. For records
that name the agent behind them (an observation, a review) and are read
by people who never talk to that agent, so the full `AgentSerializer`
and its project-scoped DM fields would be out of place."""

from __future__ import annotations

from rest_framework import serializers


class AgentIdentitySerializer(serializers.Serializer):
    slug = serializers.CharField()
    name = serializers.CharField(source='persona.name')
    role = serializers.CharField(source='persona.role')
    avatar_url = serializers.CharField(source='persona.image_url')
