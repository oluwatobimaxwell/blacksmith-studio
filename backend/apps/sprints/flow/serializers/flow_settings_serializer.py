from rest_framework import serializers

from apps.sprints.models import FlowSettings


class FlowSettingsSerializer(serializers.ModelSerializer):
    """A fixed number for each stage's limit, or null to work it out from the team, and automatic pulling."""

    class Meta:
        model = FlowSettings
        fields = [
            'plan_limit',
            'specs_limit',
            'build_limit',
            'test_limit',
            'deploy_limit',
            'auto_pull',
            'advance_on_approval',
        ]
        extra_kwargs = {
            name: {'min_value': 1, 'max_value': FlowSettings.MAX_LIMIT, 'allow_null': True, 'required': False}
            for name in ('plan_limit', 'specs_limit', 'build_limit', 'test_limit', 'deploy_limit')
        }
