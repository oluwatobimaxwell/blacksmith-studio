"""`LastSeenJWTAuthentication` — signs a request in from its token, and keeps when that person was last here."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone
from rest_framework_simplejwt.authentication import JWTAuthentication

__all__ = ['IMPERSONATOR_CLAIM', 'LastSeenJWTAuthentication']

#: On a token one person holds to act as another.
IMPERSONATOR_CLAIM = 'impersonator_id'


class LastSeenJWTAuthentication(JWTAuthentication):
    """Signing in never goes through Django's `login`, so `last_login` is kept here, where every request comes through."""

    #: A page makes many requests at once; one write covers them.
    STAMP_EVERY = timedelta(minutes=5)

    def authenticate(self, request):
        signed_in = super().authenticate(request)
        if signed_in is not None:
            user, token = signed_in
            if IMPERSONATOR_CLAIM not in token:
                self._stamp(user)
        return signed_in

    def _stamp(self, user) -> None:
        now = timezone.now()
        if user.last_login is not None and now - user.last_login < self.STAMP_EVERY:
            return
        type(user).objects.filter(pk=user.pk).update(last_login=now)
        user.last_login = now
