from rest_framework import serializers

from apps.sprints.models.enums import SandboxScope

__all__ = ['ProjectSandboxesQuerySerializer']


class ProjectSandboxesQuerySerializer(serializers.Serializer):
    #: Whose sandboxes: the chat's project's, the workspace's other projects', or all of them.
    scope = serializers.ChoiceField(choices=SandboxScope.choices, default=SandboxScope.PROJECT)
