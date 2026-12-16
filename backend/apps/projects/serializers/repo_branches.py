from rest_framework import serializers

__all__ = ['ProjectBranchSerializer']


class ProjectBranchSerializer(serializers.Serializer):
    name = serializers.CharField()
    commit_sha = serializers.CharField()
    is_default = serializers.BooleanField()
    is_protected = serializers.BooleanField()
