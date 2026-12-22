from __future__ import annotations

from rest_framework import serializers

from apps.projects.serializers.project_dashboard.dashboard_code import DashboardCodeSerializer
from apps.projects.serializers.project_dashboard.dashboard_delivery import DashboardDeliverySerializer
from apps.projects.serializers.project_dashboard.dashboard_deploys import DashboardDeploysSerializer
from apps.projects.serializers.project_dashboard.dashboard_flow import DashboardFlowSerializer
from utils.time_buckets import Granularity


class ProjectDashboardSerializer(serializers.Serializer):
    date_from = serializers.DateField()
    date_to = serializers.DateField()
    granularity = serializers.ChoiceField(choices=Granularity.choices)
    delivery = DashboardDeliverySerializer()
    code = DashboardCodeSerializer()
    flow = DashboardFlowSerializer()
    deploys = DashboardDeploysSerializer(allow_null=True)
