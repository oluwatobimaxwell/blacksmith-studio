"""Password lifecycle: change while signed in, forgot, reset.

`forgot_password` always returns 200 to avoid leaking which addresses
are registered. The real email-send + token-verify wiring is a TODO
that lands when the email infrastructure does.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.users.serializers import (
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    ResetPasswordSerializer,
)


class PasswordMixin:
    @extend_schema(
        request=ChangePasswordSerializer,
        responses={200: None},
        description='Change the current user password.',
        tags=['auth'],
    )
    @action(
        detail=False,
        methods=['post'],
        permission_classes=[IsAuthenticated],
        url_path='change-password',
    )
    def change_password(self, request):
        body = ChangePasswordSerializer(data=request.data, context={'request': request})
        body.is_valid(raise_exception=True)
        request.user.set_password(body.validated_data['new_password'])
        request.user.save()
        return Response({'detail': 'Password changed successfully.'})

    @extend_schema(
        request=ForgotPasswordSerializer,
        responses={200: None},
        description='Request a password reset email.',
        tags=['auth'],
    )
    @action(
        detail=False,
        methods=['post'],
        permission_classes=[AllowAny],
        url_path='forgot-password',
    )
    def forgot_password(self, request):
        body = ForgotPasswordSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        # TODO: queue the reset email.
        return Response(
            {'detail': 'If an account exists, a reset email has been sent.'},
        )

    @extend_schema(
        request=ResetPasswordSerializer,
        responses={200: None},
        description='Reset password using a token from the reset email.',
        tags=['auth'],
    )
    @action(
        detail=False,
        methods=['post'],
        permission_classes=[AllowAny],
        url_path='reset-password',
    )
    def reset_password(self, request):
        body = ResetPasswordSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        # TODO: verify token + reset password.
        return Response({'detail': 'Password has been reset successfully.'})
