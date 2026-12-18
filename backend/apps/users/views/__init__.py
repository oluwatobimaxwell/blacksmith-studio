"""`AuthViewSet` — a single registered ViewSet composed of one mixin
per domain (session, profile, password, password reset, firebase, account deletion).

Composition keeps every action under `/api/auth/<action>/` so URL
paths are unchanged from the pre-modularisation layout. Each mixin
owns its serializers, services, and any third-party imports.
"""

from __future__ import annotations

from rest_framework.viewsets import ViewSet

from .account_deletion import AccountDeletionMixin
from .firebase import FirebaseMixin
from .password import PasswordMixin
from .password_reset import PasswordResetMixin
from .profile import ProfileMixin
from .session import SessionMixin
from .tour_progress import TourProgressViewSet


class AuthViewSet(
    SessionMixin,
    ProfileMixin,
    PasswordMixin,
    PasswordResetMixin,
    FirebaseMixin,
    AccountDeletionMixin,
    ViewSet,
):
    """Authentication endpoints for the application."""


__all__ = ['AuthViewSet', 'TourProgressViewSet']
