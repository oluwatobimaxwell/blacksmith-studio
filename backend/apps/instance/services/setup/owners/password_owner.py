"""`PasswordOwner`: the owner's account on an instance with its own accounts: made, or given this password when the
email has one already."""

from __future__ import annotations

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

from apps.users.models import CustomUser
from apps.users.services.display_name import DisplayName

from apps.instance.exceptions import SetupRefused

__all__ = ['PasswordOwner']


class PasswordOwner:
    def make(self, *, name: str, email: str, password: str) -> CustomUser:
        user = CustomUser.objects.filter(email__iexact=email).first() or CustomUser(email=email)
        try:
            validate_password(password, user)
        except ValidationError as exc:
            raise SetupRefused({'password': ' '.join(exc.messages)}) from exc
        named = DisplayName(name)
        user.first_name = named.first if named.is_a_persons else ''
        user.last_name = named.last if named.is_a_persons else ''
        user.set_password(password)
        user.save()
        return user
