"""Changing the password while signed in. Forgetting one is Firebase's: the sign-in pages send its reset email."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.users.serializers import ChangePasswordSerializer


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
