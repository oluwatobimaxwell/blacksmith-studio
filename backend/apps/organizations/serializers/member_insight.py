"""A member's projects, for whoever runs the workspace."""

from __future__ import annotations

from rest_framework import serializers


class MemberProjectSerializer(serializers.Serializer):
    """One row in the "projects this member owns" list. Includes
    every Blacksmith project this user owns — not just ones linked
    to a team — because the org sponsors the member and the
    apprentice's whole portfolio is in scope."""

    project_id = serializers.UUIDField()
    project_name = serializers.CharField()
    project_repo_full_name = serializers.CharField(allow_blank=True)
    project_specialization = serializers.CharField(allow_blank=True)
    project_archetype = serializers.CharField(allow_blank=True)
    project_created_at = serializers.DateTimeField()
    joined_at = serializers.DateTimeField(help_text='When they joined the project; for its creator with no membership, when they made it.')
    membership_id = serializers.UUIDField(allow_null=True, help_text='Their membership on the project; null when they are on it only as its creator.')
    is_project_owner = serializers.BooleanField(help_text='They created the project, so they cannot be taken off it.')
    discipline = serializers.CharField(allow_blank=True, help_text='The key of the discipline they hold there; blank when they hold none.')
    is_invited = serializers.BooleanField(help_text='Their invite puts them on it when they accept; they are not on it yet.')
