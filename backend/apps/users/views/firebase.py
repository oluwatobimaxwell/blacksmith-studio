"""Firebase token exchange: verifies a Firebase ID token and mints
local JWT access + refresh tokens. Creates the local user on first
exchange. Reads no identity, as signing in in `session` doesn't.
"""

from __future__ import annotations

import logging

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.models.enums import SignInMethod
from apps.users.serializers import FirebaseExchangeSerializer, TokenSerializer
from apps.users.services import (
    AccountDeletionScheduler,
    FirebaseAuthError,
    FirebaseAuthService,
    SignIn,
    SignInRefused,
    SignupAttributionService,
)
from apps.users.services.firebase_setup_error import FirebaseSetupError

logger = logging.getLogger(__name__)


class FirebaseMixin:
    @extend_schema(
        request=FirebaseExchangeSerializer,
        responses={200: TokenSerializer},
        description=(
            'Exchange a verified Firebase ID token for Django JWT access + '
            'refresh tokens. Creates the local user record on first call, '
            'with where they came from when `attribution` is sent.'
        ),
        tags=['auth'],
    )
    @action(detail=False, methods=['post'], permission_classes=[AllowAny], authentication_classes=[])
    def firebase(self, request):
        try:
            SignIn.require(SignInMethod.FIREBASE)
        except SignInRefused as exc:
            return Response({'detail': exc.said}, status=status.HTTP_403_FORBIDDEN)
        body = FirebaseExchangeSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        svc = FirebaseAuthService()
        try:
            claims = svc.verify_id_token(body.validated_data['firebase_token'])
            user, created = svc.get_or_create_user_for_claims(
                claims,
                timezone=body.validated_data.get('timezone', ''),
            )
        except FirebaseAuthError as exc:
            return Response(
                {'detail': exc.said},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except FirebaseSetupError:
            logger.exception('firebase sign-in is not set up')
            return Response({'detail': FirebaseSetupError.DETAIL}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        if created:
            SignupAttributionService().record(user, body.validated_data.get('attribution'))
        AccountDeletionScheduler().cancel_on_sign_in(user)
        refresh = RefreshToken.for_user(user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        })
