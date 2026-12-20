"""`DeveloperKey` — a key the apps CLI holds, for one person in one workspace."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel
from utils.secret_token import SecretToken

__all__ = ['DeveloperKey']


class DeveloperKey(BaseModel):
    """It only manages the workspace's apps, and only while the person still may. Only its secret's hash is kept;
    the CLI is shown the whole key once."""

    #: The start of every key, so one pasted somewhere is easy to find.
    PREFIX = 'bsk_'

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='developer_keys')
    organization = models.ForeignKey(
        'organizations.Organization', on_delete=models.CASCADE, related_name='developer_keys'
    )
    #: Where it was made, as the CLI said: the computer's name.
    name = models.CharField(max_length=120)
    #: The code chat Studio made it for, to run `dev` in its sandbox: it opens a dev connection for the chat's apps
    #: and nothing else, and goes with the chat. None for a key the CLI was signed in with.
    session = models.ForeignKey(
        'sprints.ProjectSession', null=True, blank=True, on_delete=models.CASCADE, related_name='developer_keys'
    )
    secret_hash = models.CharField(max_length=64)
    last_used_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.name} ({self.user_id})'

    def new_key(self) -> str:
        """The whole key, its id and a new secret, to show the CLI once. Saved by the caller."""
        secret, self.secret_hash = SecretToken.mint()
        return f'{self.PREFIX}{self.pk.hex}.{secret}'

    @classmethod
    def split(cls, key: str) -> tuple[str, str]:
        """Its id and the secret, from a whole key; ('', '') for anything else."""
        if not key.startswith(cls.PREFIX):
            return '', ''
        key_id, _, secret = key.removeprefix(cls.PREFIX).partition('.')
        return key_id, secret

    def answers_to(self, secret: str) -> bool:
        return SecretToken.matches(self.secret_hash, secret)
