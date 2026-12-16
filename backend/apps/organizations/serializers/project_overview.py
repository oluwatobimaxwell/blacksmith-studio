"""One project in numbers, for the admin's overview.

Counts only — the rows behind them are the activity feed and the
roster next door. Plain (non-model) serializers: the services return
aggregates, not instances.
"""

from __future__ import annotations

from rest_framework import serializers


class ProjectTeamSerializer(serializers.Serializer):
    days = serializers.IntegerField()
    developers = serializers.IntegerField()
    #: Daily updates written in the window.
    updates = serializers.IntegerField()
    last_update_at = serializers.DateTimeField(allow_null=True)


class TaskStatusCountSerializer(serializers.Serializer):
    status = serializers.CharField()
    label = serializers.CharField()
    tasks = serializers.IntegerField()


class ProjectTasksSerializer(serializers.Serializer):
    """The board, counted. Every status is present, including the ones
    nothing is in."""

    days = serializers.IntegerField()
    total = serializers.IntegerField()
    #: Neither done nor cancelled — what is still owed.
    open = serializers.IntegerField()
    done = serializers.IntegerField()
    #: Finished inside the window.
    completed = serializers.IntegerField()
    #: Open work nobody has picked up.
    unassigned_open = serializers.IntegerField()
    by_status = TaskStatusCountSerializer(many=True)


class SprintStatusCountSerializer(serializers.Serializer):
    status = serializers.CharField()
    label = serializers.CharField()
    sprints = serializers.IntegerField()


class CurrentSprintSerializer(serializers.Serializer):
    """The sprint that is running — the only one anybody can still
    change the outcome of."""

    id = serializers.CharField()
    number = serializers.IntegerField()
    name = serializers.CharField()
    code = serializers.CharField(allow_blank=True)
    goal = serializers.CharField(allow_blank=True)
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    tasks = serializers.IntegerField()
    tasks_done = serializers.IntegerField()
    tasks_open = serializers.IntegerField()


class ProjectSprintsSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    by_status = SprintStatusCountSerializer(many=True)
    current = CurrentSprintSerializer(allow_null=True)


class ProjectOverviewSerializer(serializers.Serializer):
    """Who is on it, is the work moving, is the sprint going to land."""

    days = serializers.IntegerField()
    team = ProjectTeamSerializer()
    tasks = ProjectTasksSerializer()
    sprints = ProjectSprintsSerializer()
