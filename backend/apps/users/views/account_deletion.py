"""Deleting one's own account: `/api/auth/account-deletion/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.users.serializers import AccountDeletionRequestSerializer, AccountDeletionStatusSerializer
from apps.users.services import AccountDeletionError, AccountDeletionScheduler


class AccountDeletionMixin:
    @extend_schema(
        methods=['GET'], responses={200: AccountDeletionStatusSerializer}, tags=['auth'],
        operation_id='auth_account_deletion_retrieve',
        description='The reasons to pick from when leaving, and when the account will be erased if that is set.',
    )
    @extend_schema(
        methods=['POST'], request=AccountDeletionRequestSerializer, responses={201: AccountDeletionStatusSerializer}, tags=['auth'],
        operation_id='auth_account_deletion_create',
        description='Set the account to be erased after the grace period. Signing in before then cancels it.',
    )
    @action(detail=False, methods=['get', 'post'], url_path='account-deletion', permission_classes=[IsAuthenticated])
    def account_deletion(self, request):
        scheduler = AccountDeletionScheduler()
        if request.method == 'POST':
            body = AccountDeletionRequestSerializer(data=request.data)
            body.is_valid(raise_exception=True)
            try:
                scheduler.schedule(request.user, **body.validated_data)
            except AccountDeletionError as exc:
                return Response({'detail': exc.said}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            AccountDeletionStatusSerializer(scheduler.status(request.user)).data,
            status=status.HTTP_201_CREATED if request.method == 'POST' else status.HTTP_200_OK,
        )
