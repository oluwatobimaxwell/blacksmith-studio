from __future__ import annotations

from rest_framework import serializers

from apps.projects.serializers.project_dashboard.cycle_time import CycleTimeSerializer
from apps.projects.serializers.project_dashboard.stage_time import StageTimeSerializer
from apps.projects.serializers.project_dashboard.throughput_point import ThroughputPointSerializer
from apps.projects.serializers.project_dashboard.work_in_progress import WorkInProgressSerializer


class DashboardFlowSerializer(serializers.Serializer):
    cycle_time = CycleTimeSerializer()
    wip = WorkInProgressSerializer(allow_null=True)
    stage_time = StageTimeSerializer(many=True)
    throughput = ThroughputPointSerializer(many=True)
