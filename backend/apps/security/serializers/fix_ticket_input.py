from rest_framework import serializers

from apps.security.serializers.finding_ids import FindingIdsSerializer

__all__ = ['FixTicketInputSerializer']


class FixTicketInputSerializer(FindingIdsSerializer):
    """Body for writing a fix ticket: the findings it clears, and the sprint it goes into, the backlog when none."""

    sprint_id = serializers.UUIDField(required=False, allow_null=True)
