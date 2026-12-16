from __future__ import annotations

from rest_framework import serializers

__all__ = [
    'ExtraSeatsRequestSerializer',
    'ExtraTrialsCheckoutRequestSerializer',
    'ExtraTrialsCheckoutResponseSerializer',
]

SUBJECT_KIND_CHOICES = (('organization', 'organization'),)


class ExtraSeatsRequestSerializer(serializers.Serializer):
    subject_kind = serializers.ChoiceField(choices=SUBJECT_KIND_CHOICES, default='organization')
    subject_id = serializers.UUIDField()
    #: The extra seats the subscription should have, not how many to add.
    quantity = serializers.IntegerField(min_value=0, max_value=500)


class ExtraTrialsCheckoutRequestSerializer(serializers.Serializer):
    subject_kind = serializers.ChoiceField(choices=SUBJECT_KIND_CHOICES, default='organization')
    subject_id = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1, max_value=100)
    success_path = serializers.CharField()
    cancel_path = serializers.CharField()


class ExtraTrialsCheckoutResponseSerializer(serializers.Serializer):
    url = serializers.URLField()
