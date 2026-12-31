from rest_framework import serializers

from apps.sandboxes.enums import OperationKind, SandboxState

__all__ = ['ProjectSandboxSerializer']


class ProjectSandboxSerializer(serializers.Serializer):
    """One sandbox up, or coming up, for the project."""

    id = serializers.UUIDField()
    name = serializers.CharField()
    #: The project it runs for, which may be another of the workspace's.
    project_id = serializers.UUIDField()
    project_name = serializers.CharField()
    state = serializers.ChoiceField(choices=SandboxState.choices)
    #: Something works in it: work holding it, or an agent's turn.
    is_busy = serializers.BooleanField()
    #: The work holding it, and since when; null when nothing holds it.
    busy_with = serializers.ChoiceField(choices=OperationKind.choices, allow_null=True)
    busy_since = serializers.DateTimeField(allow_null=True)
    #: What it runs for: a chat, a ticket, or the project itself (a scan, a base build).
    holder_kind = serializers.ChoiceField(choices=['chat', 'ticket', 'project'])
    holder_id = serializers.UUIDField(allow_null=True)
    holder_code = serializers.CharField(allow_blank=True)
    holder_title = serializers.CharField(allow_blank=True)
    owner_name = serializers.CharField(allow_blank=True)
    #: The agent whose turn runs in it; '' when no turn does.
    agent_slug = serializers.CharField(allow_blank=True)
    agent_name = serializers.CharField(allow_blank=True)
    last_used_at = serializers.DateTimeField()
    #: Whether the reader may free it now, and why not when they may not.
    can_free = serializers.BooleanField()
    free_refusal = serializers.CharField(allow_blank=True)
