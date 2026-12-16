"""A workspace's work and infrastructure on the wire. Mirrors `WorkOverview`."""

from __future__ import annotations

from rest_framework import serializers

from apps.organizations.serializers.work_overview.work_project import WorkProjectSerializer


class WorkOverviewSerializer(serializers.Serializer):
    projects = WorkProjectSerializer(many=True)
