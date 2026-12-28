from rest_framework import serializers

from apps.sprints.models import FlowSettings


class FlowSettingsSerializer(serializers.ModelSerializer):
    """A fixed number for each stage's limit, or null to work it out from the team, automatic pulling, and the stages
    that run with no one there, in the board's order whatever order they were sent in."""

    automatic_stages = serializers.ListField(
        child=serializers.ChoiceField(choices=FlowSettings.AUTOMATIC_STAGES), required=False
    )

    class Meta:
        model = FlowSettings
        fields = [
            'plan_limit',
            'specs_limit',
            'build_limit',
            'review_limit',
            'test_limit',
            'deploy_limit',
            'auto_pull',
            'advance_on_approval',
            'automatic_stages',
        ]
        extra_kwargs = {
            name: {'min_value': 1, 'max_value': FlowSettings.MAX_LIMIT, 'allow_null': True, 'required': False}
            for name in ('plan_limit', 'specs_limit', 'build_limit', 'review_limit', 'test_limit', 'deploy_limit')
        }

    def validate_automatic_stages(self, stages: list[str]) -> list[str]:
        return [stage for stage in FlowSettings.AUTOMATIC_STAGES if stage in stages]
