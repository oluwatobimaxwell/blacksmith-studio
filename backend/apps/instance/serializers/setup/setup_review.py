from rest_framework import serializers

from apps.instance.serializers.setup.check_result import CheckResultSerializer
from apps.instance.serializers.setup.setup_state import SetupStateSerializer
from apps.instance.serializers.setup.step_value import StepValueSerializer


class SetupReviewSerializer(SetupStateSerializer):
    checks = CheckResultSerializer(many=True)
    steps = serializers.DictField(child=StepValueSerializer(many=True))
    missing_steps = serializers.ListField(child=serializers.CharField())
    features_off = serializers.ListField(child=serializers.CharField())
    can_finish = serializers.BooleanField()
