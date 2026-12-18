"""Forgetting a password, on an instance with its own accounts: a link by email, then a new password from it. On
Firebase, the sign-in pages ask Firebase for its reset email instead."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.users.models.enums import SignInMethod
from apps.users.serializers import PasswordResetConfirmSerializer, PasswordResetRequestSerializer
from apps.users.services import PasswordReset, PasswordResetRefused, SignIn, SignInRefused

SENT = 'If an account has that email, a link to reset its password is on its way.'


class PasswordResetMixin:
    @extend_schema(
        request=PasswordResetRequestSerializer,
        responses={200: None},
        description='Email a link to reset the password of the account with this email, if there is one.',
        tags=['auth'],
    )
    @action(
        detail=False,
        methods=['post'],
        permission_classes=[AllowAny],
        authentication_classes=[],
        url_path='password-reset',
    )
    def password_reset(self, request):
        body = PasswordResetRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            SignIn.require(SignInMethod.PASSWORD)
        except SignInRefused as exc:
            return Response({'detail': exc.said}, status=status.HTTP_403_FORBIDDEN)
        PasswordReset().send(body.validated_data['email'])
        return Response({'detail': SENT})

    @extend_schema(
        request=PasswordResetConfirmSerializer,
        responses={200: None},
        description='Set a new password with the code from a reset link.',
        tags=['auth'],
    )
    @action(
        detail=False,
        methods=['post'],
        permission_classes=[AllowAny],
        authentication_classes=[],
        url_path='password-reset/confirm',
    )
    def password_reset_confirm(self, request):
        body = PasswordResetConfirmSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            SignIn.require(SignInMethod.PASSWORD)
            PasswordReset.confirm(body.validated_data['code'], body.validated_data['new_password'])
        except SignInRefused as exc:
            return Response({'detail': exc.said}, status=status.HTTP_403_FORBIDDEN)
        except PasswordResetRefused as exc:
            return Response({'detail': exc.said}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'detail': 'Your password is changed. Sign in with it.'})
