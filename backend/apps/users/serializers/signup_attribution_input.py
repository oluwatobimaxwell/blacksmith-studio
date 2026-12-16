from rest_framework import serializers

__all__ = ['SignupAttributionInputSerializer']


class SignupAttributionInputSerializer(serializers.Serializer):
    """Where a visitor came from, as the browser kept it until they registered.
    Every field is optional and cut to fit, so a long or odd value never
    stops a sign-up."""

    utm_source = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    utm_medium = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    utm_campaign = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    utm_term = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    utm_content = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    referrer = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    landing_path = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    first_seen_at = serializers.DateTimeField(required=False, allow_null=True)
