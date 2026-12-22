from __future__ import annotations

from rest_framework import serializers

from apps.projects.serializers.project_dashboard.review_outcomes import ReviewOutcomesSerializer


class DashboardCodeSerializer(serializers.Serializer):
    prs_opened = serializers.IntegerField()
    prs_merged = serializers.IntegerField()
    review_outcomes = ReviewOutcomesSerializer()
