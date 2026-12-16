"""Read-only aggregate counts for the dashboard. All fields are
truthful counts of rows we own — none require a GitHub round-trip."""

from __future__ import annotations

from rest_framework import serializers


class UserStatsSerializer(serializers.Serializer):
    projects_count = serializers.IntegerField()
    sprints_planned = serializers.IntegerField()
    sprints_active = serializers.IntegerField()
    sprints_completed = serializers.IntegerField()
    tasks_in_progress = serializers.IntegerField()
    tasks_done = serializers.IntegerField()
    prs_opened = serializers.IntegerField()
    branches_created = serializers.IntegerField()
