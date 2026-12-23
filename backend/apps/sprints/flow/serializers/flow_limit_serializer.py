from rest_framework import serializers


class FlowLimitSerializer(serializers.Serializer):
    """A stage's limit and where it comes from: people times a number each, a number somebody fixed, or the
    workspace's sandboxes for Build."""

    limit = serializers.IntegerField()
    people = serializers.IntegerField()
    per_person = serializers.IntegerField()
    wanted = serializers.IntegerField(
        help_text="The fixed number or the team's, before Build is held to the sandboxes."
    )
    sandboxes = serializers.IntegerField(
        allow_null=True, help_text="The sandboxes that set Build's limit, when they do."
    )
    fixed = serializers.BooleanField()
