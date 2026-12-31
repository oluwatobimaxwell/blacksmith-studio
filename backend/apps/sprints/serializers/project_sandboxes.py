from rest_framework import serializers

from apps.sprints.serializers.project_sandbox import ProjectSandboxSerializer

__all__ = ['ProjectSandboxesSerializer']


class ProjectSandboxesSerializer(serializers.Serializer):
    """The project's sandboxes, and how many of the workspace's machines are in use out of how many it may have."""

    in_use = serializers.IntegerField()
    #: Null with sandboxes turned off.
    limit = serializers.IntegerField(allow_null=True)
    #: The most one workspace may have; `limit` is lower when the server runs fewer.
    allowance = serializers.IntegerField()
    #: Every machine it may have is in use: a new turn waits until one is freed.
    is_full = serializers.BooleanField()
    sandboxes = ProjectSandboxSerializer(many=True)
