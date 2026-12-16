from rest_framework import serializers

from apps.instance.serializers.setup.check_finding import CheckFindingSerializer


class CheckResultSerializer(CheckFindingSerializer):
    key = serializers.CharField()
    title = serializers.CharField()
    group = serializers.CharField()
    group_label = serializers.CharField()
    kind = serializers.CharField()
    #: A required check that failed: setup cannot go on.
    blocks_setup = serializers.BooleanField()
