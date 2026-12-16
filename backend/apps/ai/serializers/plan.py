"""Serializer for the `DevelopmentPlan` resource."""

from rest_framework import serializers

from apps.ai.models import DevelopmentPlan


class DevelopmentPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = DevelopmentPlan
        fields = [
            'id',
            'interview',
            'user',
            'project',
            'starting_level',
            'calibration_text',
            'expected_arc_text',
            'focus_areas',
            'status',
            'version',
            'accepted_at',
            'expires_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields
