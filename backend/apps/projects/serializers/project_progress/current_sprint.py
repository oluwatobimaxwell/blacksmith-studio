from rest_framework import serializers

__all__ = ['CurrentSprintProgressSerializer']


class CurrentSprintProgressSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    number = serializers.IntegerField()
    name = serializers.CharField()
    outcome = serializers.CharField(allow_blank=True)
    planned_start = serializers.DateField()
    planned_end = serializers.DateField()
    started_at = serializers.DateTimeField(allow_null=True)
    days_left = serializers.IntegerField()
    is_overdue = serializers.BooleanField()
    tasks_total = serializers.IntegerField()
    tasks_done = serializers.IntegerField()
    tasks_remaining = serializers.IntegerField()
    tasks_in_progress = serializers.IntegerField()
    #: On the board and not done: what Home lists before "+N more".
    open_tasks_count = serializers.IntegerField()
