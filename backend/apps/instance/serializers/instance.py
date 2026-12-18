from rest_framework import serializers

from apps.users.models.enums import SignInMethod

from apps.instance.serializers.firebase_web_config import FirebaseWebConfigSerializer


class InstanceSerializer(serializers.Serializer):
    """What an app reads before anything else: how this deployment bills,
    which apps it runs, which kinds of workspace it offers, how people sign
    in, and the Firebase project when it signs in with one."""

    billing_mode = serializers.CharField()
    apps = serializers.ListField(child=serializers.CharField())
    workspace_kinds = serializers.ListField(child=serializers.CharField())
    #: How people sign in: with the instance's own accounts, or with Firebase.
    sign_in_method = serializers.ChoiceField(choices=SignInMethod.choices)
    firebase = FirebaseWebConfigSerializer()
    #: True on a self-hosted instance until its setup wizard is finished.
    needs_setup = serializers.BooleanField()
    #: Only someone with a standing invitation may make an account.
    sign_up_invite_only = serializers.BooleanField()
