from rest_framework import serializers

__all__ = ['TaskUsageSerializer', 'UsageTotalsSerializer']


class UsageTotalsSerializer(serializers.Serializer):
    """Tokens as the provider billed them. `total_tokens` adds input, cache reads, cache writes and output."""

    calls = serializers.IntegerField()
    input_tokens = serializers.IntegerField()
    cached_input_tokens = serializers.IntegerField()
    cache_creation_input_tokens = serializers.IntegerField()
    output_tokens = serializers.IntegerField()
    total_tokens = serializers.IntegerField()
    credits = serializers.IntegerField()


class RunUsageSerializer(serializers.Serializer):
    run_id = serializers.UUIDField()
    kind = serializers.CharField()
    agent_slug = serializers.CharField()
    state = serializers.CharField()
    started_at = serializers.DateTimeField(allow_null=True)
    ended_at = serializers.DateTimeField(allow_null=True)
    totals = UsageTotalsSerializer()


class TaskUsageSerializer(serializers.Serializer):
    """What a ticket's work used, in total and run by run, newest first."""

    total = UsageTotalsSerializer()
    runs = RunUsageSerializer(many=True)
