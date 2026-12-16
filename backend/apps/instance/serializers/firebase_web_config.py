from rest_framework import serializers


class FirebaseWebConfigSerializer(serializers.Serializer):
    """The Firebase project the web app signs in with. Public: every
    browser that opens the app is given it."""

    api_key = serializers.CharField(allow_blank=True)
    auth_domain = serializers.CharField(allow_blank=True)
    project_id = serializers.CharField(allow_blank=True)
    app_id = serializers.CharField(allow_blank=True)
