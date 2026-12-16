"""Serializers for the usage-history read model (`UsageHistoryService`).

Plain (non-model) serializers — the service returns dicts, not
querysets — describing the histogram series, the by-kind breakdown,
the totals, and the paginated event rows the Usage page renders.
"""

from rest_framework import serializers

from utils.time_buckets import Granularity


class UsageHistoryTotalsSerializer(serializers.Serializer):
    # Credits + events only — provider COGS is intentionally not exposed.
    credits = serializers.IntegerField()
    events = serializers.IntegerField()


class UsageHistoryPointSerializer(serializers.Serializer):
    """One histogram bucket. `bucket` is the bucket's start date; its
    width (day/week/month) is carried once on the parent as
    `granularity`."""

    bucket = serializers.DateField()
    credits = serializers.IntegerField()
    events = serializers.IntegerField()


class UsageHistoryKindSerializer(serializers.Serializer):
    kind = serializers.CharField()
    label = serializers.CharField()
    credits = serializers.IntegerField()
    events = serializers.IntegerField()


class UsageHistoryMemberSerializer(serializers.Serializer):
    user_id = serializers.IntegerField(allow_null=True)
    name = serializers.CharField()
    credits = serializers.IntegerField()
    events = serializers.IntegerField()


class UsageHistoryEventSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    created_at = serializers.DateTimeField()
    kind = serializers.CharField()
    label = serializers.CharField()
    credits_charged = serializers.IntegerField()
    project_name = serializers.CharField(allow_null=True)
    member_name = serializers.CharField(allow_null=True)
    input_tokens = serializers.IntegerField()
    output_tokens = serializers.IntegerField()
    cached_input_tokens = serializers.IntegerField()
    cache_creation_input_tokens = serializers.IntegerField()


class UsageHistorySerializer(serializers.Serializer):
    date_from = serializers.DateField()
    date_to = serializers.DateField()
    granularity = serializers.ChoiceField(choices=Granularity.choices)
    totals = UsageHistoryTotalsSerializer()
    series = UsageHistoryPointSerializer(many=True)
    by_kind = UsageHistoryKindSerializer(many=True)
    by_member = UsageHistoryMemberSerializer(many=True)
    events = UsageHistoryEventSerializer(many=True)
    has_more = serializers.BooleanField()
