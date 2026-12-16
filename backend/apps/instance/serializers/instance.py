from rest_framework import serializers

from apps.instance.serializers.firebase_web_config import FirebaseWebConfigSerializer


class InstanceSerializer(serializers.Serializer):
    """What an app reads before anything else: how this deployment bills,
    which apps it runs, which kinds of workspace it offers, and the Firebase
    project it signs in with."""

    billing_mode = serializers.CharField()
    apps = serializers.ListField(child=serializers.CharField())
    workspace_kinds = serializers.ListField(child=serializers.CharField())
    firebase = FirebaseWebConfigSerializer()
    #: True on a self-hosted instance until its setup wizard is finished.
    needs_setup = serializers.BooleanField()
    #: Only someone with a standing invitation may make an account.
    sign_up_invite_only = serializers.BooleanField()
