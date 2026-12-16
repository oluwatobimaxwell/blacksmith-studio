"""Wire shape of `GET /api/projects/{id}/dashboard/`.

Re-exported via `__all__` for ENUM_NAME_OVERRIDES discovery.
"""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers import DeployFiguresSerializer
from apps.sprints.models import SprintStatus
from utils.date_window import DateWindowParamsSerializer
from utils.time_buckets import Granularity

# Three years, so "all time" on a long project still fits in month
# buckets, without letting a custom range ask for thousands of points.
MAX_SPAN_DAYS = 1096


class ProjectDashboardQueryParamsSerializer(DateWindowParamsSerializer):
    max_span_days = MAX_SPAN_DAYS


class SprintVelocitySerializer(serializers.Serializer):
    sprint_id = serializers.UUIDField()
    number = serializers.IntegerField()
    code = serializers.CharField()
    name = serializers.CharField()
    status = serializers.ChoiceField(choices=SprintStatus.choices)
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    planned = serializers.IntegerField()
    shipped = serializers.IntegerField()


class DashboardDeliverySerializer(serializers.Serializer):
    sprints_completed = serializers.IntegerField()
    tasks_planned = serializers.IntegerField()
    tasks_shipped = serializers.IntegerField()
    velocity = SprintVelocitySerializer(many=True)


class ReviewOutcomesSerializer(serializers.Serializer):
    approved = serializers.IntegerField()
    changes_requested = serializers.IntegerField()
    pending_or_incomplete = serializers.IntegerField()


class DashboardCodeSerializer(serializers.Serializer):
    prs_opened = serializers.IntegerField()
    prs_merged = serializers.IntegerField()
    review_outcomes = ReviewOutcomesSerializer()


class CycleTimeSerializer(serializers.Serializer):
    median_hours = serializers.FloatField(allow_null=True)
    p90_hours = serializers.FloatField(allow_null=True)
    sample_size = serializers.IntegerField()


class WorkInProgressSerializer(serializers.Serializer):
    sprint_id = serializers.UUIDField()
    sprint_number = serializers.IntegerField()
    sprint_name = serializers.CharField()
    todo = serializers.IntegerField()
    in_progress = serializers.IntegerField()
    in_review = serializers.IntegerField()
    blocked = serializers.IntegerField()


class ThroughputPointSerializer(serializers.Serializer):
    bucket = serializers.DateField()
    tasks_started = serializers.IntegerField()
    tasks_shipped = serializers.IntegerField()
    prs_merged = serializers.IntegerField()


class DashboardFlowSerializer(serializers.Serializer):
    cycle_time = CycleTimeSerializer()
    wip = WorkInProgressSerializer(allow_null=True)
    throughput = ThroughputPointSerializer(many=True)


class DashboardDeploysSerializer(serializers.Serializer):
    #: The environment the project's production deploys go to.
    environment = serializers.CharField()
    figures = DeployFiguresSerializer()


class ProjectDashboardSerializer(serializers.Serializer):
    date_from = serializers.DateField()
    date_to = serializers.DateField()
    granularity = serializers.ChoiceField(choices=Granularity.choices)
    delivery = DashboardDeliverySerializer()
    code = DashboardCodeSerializer()
    flow = DashboardFlowSerializer()
    deploys = DashboardDeploysSerializer(allow_null=True)


__all__ = [
    'CycleTimeSerializer',
    'DashboardCodeSerializer',
    'DashboardDeliverySerializer',
    'DashboardDeploysSerializer',
    'DashboardFlowSerializer',
    'ProjectDashboardQueryParamsSerializer',
    'ProjectDashboardSerializer',
    'ReviewOutcomesSerializer',
    'SprintVelocitySerializer',
    'ThroughputPointSerializer',
    'WorkInProgressSerializer',
]
