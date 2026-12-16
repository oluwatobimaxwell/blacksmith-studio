"""One project on the work overview: its sprint, its environments and its open pull requests."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers import EnvironmentGlanceSerializer

from apps.organizations.serializers.work_overview.open_pull_request_counts import OpenPullRequestCountsSerializer
from apps.organizations.serializers.work_overview.work_sprint import WorkSprintSerializer


class WorkProjectSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    last_activity = serializers.DateTimeField(allow_null=True)
    sprint = WorkSprintSerializer(allow_null=True)
    environments = EnvironmentGlanceSerializer(many=True)
    pull_requests = OpenPullRequestCountsSerializer()
