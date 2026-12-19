"""`DeveloperSignIn` — the apps CLI asking for a key, until the person approves it in Studio."""

from __future__ import annotations

from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.studio_apps.models.enums.developer_sign_in_state import DeveloperSignInState
from utils.models import BaseModel
from utils.secret_token import SecretToken
from utils.short_code import ShortCode

__all__ = ['DeveloperSignIn']


class DeveloperSignIn(BaseModel):
    """The CLI holds a secret device code and polls with it; the person types or follows the short user code in
    Studio, chooses the workspace, and approves. Good for ten minutes."""

    LASTS = timedelta(minutes=10)
    #: The code the person is shown: no vowels, so it spells no words.
    CODE = ShortCode('BCDFGHJKLMNPQRSTVWXZ23456789', groups=2, group_length=4)

    device_hash = models.CharField(max_length=64, unique=True)
    user_code = models.CharField(max_length=CODE.length, unique=True)
    #: The computer's name, as the CLI said it.
    name = models.CharField(max_length=120)
    state = models.CharField(max_length=16, choices=DeveloperSignInState.choices, default=DeveloperSignInState.PENDING)
    expires_at = models.DateTimeField()
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.CASCADE, related_name='+'
    )
    organization = models.ForeignKey(
        'organizations.Organization', null=True, blank=True, on_delete=models.CASCADE, related_name='+'
    )

    def __str__(self) -> str:
        return f'{self.user_code} ({self.state})'

    @classmethod
    def begin(cls, name: str) -> tuple[DeveloperSignIn, str]:
        """A new sign-in and its device code, which only the CLI is shown."""
        device_code, device_hash = SecretToken.mint()
        made = cls.objects.create(
            device_hash=device_hash,
            user_code=ShortCode.normal(cls.CODE.new()),
            name=name,
            expires_at=timezone.now() + cls.LASTS,
        )
        return made, device_code

    @property
    def expired(self) -> bool:
        return timezone.now() >= self.expires_at

    @property
    def shown_code(self) -> str:
        """The user code as people read it: "BCDF-GHJK"."""
        return self.CODE.grouped(self.user_code)

    @classmethod
    def code_of(cls, typed: str) -> str:
        """A user code as stored, from however it was typed."""
        return ShortCode.normal(typed)
