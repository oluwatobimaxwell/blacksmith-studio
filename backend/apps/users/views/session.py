"""Session lifecycle: login, register, logout, refresh.

Signing in reads no identity (`authentication_classes=[]`): a browser still
holding a token for a deleted user would otherwise be turned away from the
very endpoints that replace it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.serializers import LoginSerializer, RegisterSerializer, TokenSerializer
from apps.users.models.enums import SignInMethod
from apps.users.services import AccountDeletionScheduler, SignIn, SignInRefused, TokenRefreshService


def _token_pair_for(user) -> dict:
    refresh = RefreshToken.for_user(user)
    return {'access': str(refresh.access_token), 'refresh': str(refresh)}


class SessionMixin:
    @extend_schema(
        request=LoginSerializer,
        responses={200: TokenSerializer},
        description='Authenticate with email and password. Returns JWT access and refresh tokens.',
        tags=['auth'],
    )
    @action(detail=False, methods=['post'], permission_classes=[AllowAny], authentication_classes=[])
    def login(self, request):
        body = LoginSerializer(data=request.data, context={'request': request})
        body.is_valid(raise_exception=True)
        AccountDeletionScheduler().cancel_on_sign_in(body.validated_data['user'])
        return Response(_token_pair_for(body.validated_data['user']))

    @extend_schema(
        request=RegisterSerializer,
        responses={201: TokenSerializer},
        description='Create an account with an email and password, on an instance with its own accounts. Returns JWT tokens.',
        tags=['auth'],
    )
    @action(detail=False, methods=['post'], permission_classes=[AllowAny], authentication_classes=[])
    def register(self, request):
        try:
            SignIn.require(SignInMethod.PASSWORD)
        except SignInRefused as exc:
            return Response({'detail': exc.said}, status=status.HTTP_403_FORBIDDEN)
        body = RegisterSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        user = body.save()
        return Response(_token_pair_for(user), status=status.HTTP_201_CREATED)

    @extend_schema(
        request=None,
        responses={200: None},
        description='Logout by blacklisting the refresh token.',
        tags=['auth'],
    )
    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated])
    def logout(self, request):
        refresh_token = request.data.get('refresh')
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except TokenError:
                # Token already blacklisted or invalid — idempotent logout.
                pass
        return Response({'detail': 'Successfully logged out.'})

    @extend_schema(
        request=None,
        responses={200: TokenSerializer},
        description='Refresh the access token using a valid refresh token.',
        tags=['auth'],
    )
    @action(detail=False, methods=['post'], permission_classes=[AllowAny], authentication_classes=[])
    def refresh(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response(
                {'detail': 'Refresh token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            return Response(TokenRefreshService().refresh(refresh_token))
        except TokenError:
            return Response(
                {'detail': 'Invalid or expired refresh token.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
