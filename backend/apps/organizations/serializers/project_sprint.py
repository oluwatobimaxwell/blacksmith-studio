"""A project's sprints, for the admin's list and the one they open.

A row and its board: the counts are annotated onto the queryset, so
the list is right however many sprints there are and whoever reads it
never counts tasks themselves.

The brief is on the detail alone. It is the sprint written out in
full, and a page of ten rows does not need ten of them.
"""

from __future__ import annotations

from rest_framework import serializers


class OrgProjectSprintSerializer(serializers.Serializer):
    id = serializers.CharField()
    number = serializers.IntegerField()
    name = serializers.CharField()
    code = serializers.CharField(allow_blank=True)
    goal = serializers.CharField(allow_blank=True)
    status = serializers.CharField()
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    completed_at = serializers.DateTimeField(allow_null=True)
    #: Every task in the sprint.
    tasks = serializers.IntegerField(source='task_count')
    tasks_done = serializers.IntegerField(source='done_count')
    #: Neither done nor cancelled — what the sprint still owes.
    tasks_open = serializers.IntegerField(source='open_count')


class OrgProjectSprintDetailSerializer(OrgProjectSprintSerializer):
    """One sprint, opened: the row plus what it was briefed to do."""

    brief = serializers.CharField(allow_blank=True)
    brief_set_at = serializers.DateTimeField(allow_null=True)
    started_at = serializers.DateTimeField(allow_null=True)
