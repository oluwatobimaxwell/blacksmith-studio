from rest_framework import serializers

from apps.users.models import SignupAttribution

__all__ = ['SignupAttributionSerializer']


class SignupAttributionSerializer(serializers.ModelSerializer):
    """Who sent a user, as admin reads it."""

    class Meta:
        model = SignupAttribution
        fields = [
            'source', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
            'referrer', 'landing_path', 'first_seen_at',
        ]
        read_only_fields = fields
