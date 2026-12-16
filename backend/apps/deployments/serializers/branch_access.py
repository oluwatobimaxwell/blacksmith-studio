"""What the person asking may do with a branch's feature environment."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['BranchAccessQuerySerializer', 'BranchAccessSerializer']


class BranchAccessQuerySerializer(serializers.Serializer):
    branch = serializers.CharField(max_length=255)


class BranchAccessSerializer(serializers.Serializer):
    branch = serializers.CharField()
    #: They own work on it, or manage the project: they deploy it, redeploy it and take it down.
    can_deploy = serializers.BooleanField()
