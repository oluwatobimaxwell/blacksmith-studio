"""How the API schema describes `LastSeenJWTAuthentication`: as the JWT sign-in it is."""

from __future__ import annotations

from drf_spectacular.contrib.rest_framework_simplejwt import SimpleJWTScheme

__all__ = ['LastSeenJWTScheme']


class LastSeenJWTScheme(SimpleJWTScheme):
    target_class = 'apps.users.authentication.LastSeenJWTAuthentication'
