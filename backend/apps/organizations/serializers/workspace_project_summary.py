"""The org's projects in numbers, for the dashboard."""

from __future__ import annotations

from rest_framework import serializers


class WorkspaceProjectSummarySerializer(serializers.Serializer):
    """Counts only — the rows are the paginated list next door."""

    days = serializers.IntegerField()
    total = serializers.IntegerField()
    #: Projects nobody has joined their owner on. A fact about a
    #: project, not a complaint — most of them are built by one
    #: person.
    solo = serializers.IntegerField()
    #: Projects touched inside the window.
    moving = serializers.IntegerField()
