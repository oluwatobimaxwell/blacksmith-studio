"""Sign-in / sign-up / token-exchange serializers."""

from __future__ import annotations

from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.users.models import CustomUser
from apps.users.serializers.signup_attribution_input import SignupAttributionInputSerializer


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get('request'),
            email=attrs['email'],
            password=attrs['password'],
        )
        if not user:
            raise serializers.ValidationError('Invalid email or password.')
        if not user.is_active:
            raise serializers.ValidationError('User account is disabled.')
        attrs['user'] = user
        return attrs


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = CustomUser
        fields = ['email', 'first_name', 'last_name', 'password', 'password_confirm']

    def validate_email(self, value):
        from apps.users.services.sign_up_policy import INVITE_ONLY_MESSAGE, SignUpPolicy

        if not SignUpPolicy.allows(value):
            raise serializers.ValidationError(INVITE_ONLY_MESSAGE)
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs.pop('password_confirm'):
            raise serializers.ValidationError(
                {'password_confirm': 'Passwords do not match.'},
            )
        return attrs

    def create(self, validated_data):
        return CustomUser.objects.create_user(**validated_data)


class TokenSerializer(serializers.Serializer):
    """JWT access + refresh pair."""
    access = serializers.CharField()
    refresh = serializers.CharField()


class FirebaseExchangeSerializer(serializers.Serializer):
    """Body for POST /api/auth/firebase/ — Firebase ID token + IANA
    timezone (best-effort, used to localise emails / UI), and where the
    visitor came from, kept when this call creates their account."""
    firebase_token = serializers.CharField(write_only=True)
    timezone = serializers.CharField(required=False, allow_blank=True, default='')
    attribution = SignupAttributionInputSerializer(required=False)
