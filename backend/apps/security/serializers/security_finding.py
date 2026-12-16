"""A finding as the Security page shows it. Never a secret's value: none is kept."""

from __future__ import annotations

from rest_framework import serializers

from apps.security.models import SecurityFinding
from apps.security.serializers.fix_ticket import FixTicketSerializer

__all__ = ['SecurityFindingSerializer']


class SecurityFindingSerializer(serializers.ModelSerializer):
    first_seen_at = serializers.DateTimeField(source='created_at', read_only=True)
    last_seen_at = serializers.DateTimeField(source='last_seen.created_at', read_only=True, allow_null=True)
    fix_ticket = FixTicketSerializer(source='fix_task', read_only=True, allow_null=True, help_text='The ticket written to fix it, if one was.')

    class Meta:
        model = SecurityFinding
        fields = [
            'id', 'kind', 'tool', 'rule', 'severity', 'status', 'title', 'description', 'location', 'first_seen_at',
            'last_seen_at', 'fixed_at', 'fix_ticket', 'muted_note',
        ]
        read_only_fields = fields
