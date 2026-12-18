"""`PasswordResetCode`: the code a password reset link carries. It names the account and holds Django's reset token,
which stops working once the password changes or the hour is up."""

from __future__ import annotations

from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

from apps.users.models import CustomUser

__all__ = ['PasswordResetCode']

SEPARATOR = '.'


class PasswordResetCode:
    @staticmethod
    def make(user: CustomUser) -> str:
        return f'{urlsafe_base64_encode(force_bytes(user.pk))}{SEPARATOR}{default_token_generator.make_token(user)}'

    @staticmethod
    def user_for(code: str) -> CustomUser | None:
        """The active account the code was made for, while it still works; else none."""
        uid, _, token = (code or '').partition(SEPARATOR)
        try:
            user = CustomUser.objects.get(pk=force_str(urlsafe_base64_decode(uid)), is_active=True)
        except (CustomUser.DoesNotExist, ValueError, TypeError, OverflowError):
            return None
        return user if default_token_generator.check_token(user, token) else None
