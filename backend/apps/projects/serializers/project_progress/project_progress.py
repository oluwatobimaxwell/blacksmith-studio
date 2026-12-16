from rest_framework import serializers

from apps.projects.serializers.project_progress.current_sprint import CurrentSprintProgressSerializer

__all__ = ['ProjectProgressSerializer']


class ProjectProgressSerializer(serializers.Serializer):
    #: The reader has a task whose pull request has not landed.
    has_open_pr = serializers.BooleanField()
    current_sprint = CurrentSprintProgressSerializer(allow_null=True)
