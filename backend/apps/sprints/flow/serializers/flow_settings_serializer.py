from rest_framework import serializers

from apps.sprints.models import FlowSettings


class FlowSettingsSerializer(serializers.ModelSerializer):
    """A fixed number for each stage's limit, or null to work it out from the team, and automatic pulling."""

    plan_limit = serializers.IntegerField(min_value=1, allow_null=True, required=False)
    design_limit = serializers.IntegerField(min_value=1, allow_null=True, required=False)
    build_limit = serializers.IntegerField(min_value=1, allow_null=True, required=False)
    test_limit = serializers.IntegerField(min_value=1, allow_null=True, required=False)
    deploy_limit = serializers.IntegerField(min_value=1, allow_null=True, required=False)

    class Meta:
        model = FlowSettings
        fields = ['plan_limit', 'design_limit', 'build_limit', 'test_limit', 'deploy_limit', 'auto_pull']
