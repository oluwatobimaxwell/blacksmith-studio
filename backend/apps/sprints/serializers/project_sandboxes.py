from rest_framework import serializers

from apps.sprints.serializers.project_sandbox import ProjectSandboxSerializer

__all__ = ['ProjectSandboxesSerializer']


class ProjectSandboxesSerializer(serializers.Serializer):
    """The project's sandboxes, and how many of the workspace's machines are in use out of how many it may have."""

    in_use = serializers.IntegerField()
    #: Null with sandboxes turned off.
    limit = serializers.IntegerField(allow_null=True)
    sandboxes = ProjectSandboxSerializer(many=True)
