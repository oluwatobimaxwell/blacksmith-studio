"""`TokenRefreshService` — a new access token for a refresh token whose
user can still sign in."""

from __future__ import annotations

from django.contrib.auth import get_user_model
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken

__all__ = ['TokenRefreshService']


class TokenRefreshService:
    def refresh(self, refresh_token: str) -> dict:
        """Raises `TokenError` for a bad or expired token, and for one
        whose user has been deleted or may no longer sign in: otherwise
        a browser holding it gets fresh tokens for nobody, forever."""
        token = RefreshToken(refresh_token)
        user_id = token.payload.get(api_settings.USER_ID_CLAIM)
        user = get_user_model().objects.filter(**{api_settings.USER_ID_FIELD: user_id}).first()
        if user is None or not api_settings.USER_AUTHENTICATION_RULE(user):
            raise TokenError('The account for this token no longer signs in.')
        return {'access': str(token.access_token), 'refresh': str(token)}
