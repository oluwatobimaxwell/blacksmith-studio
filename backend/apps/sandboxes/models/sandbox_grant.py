"""`SandboxGrant` — what every pass a sandbox holds has in common."""

from __future__ import annotations

from django.db import models
from django.utils import timezone

from utils.models import BaseModel

__all__ = ['SandboxGrant']


class SandboxGrant(BaseModel):
    """A token the sandbox holds in place of a credential, good until it
    expires or is revoked. Only a hash of the token is kept, so a row read
    from the database is not a way in."""

    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        abstract = True
        indexes = [models.Index(fields=['expires_at'])]

    @property
    def is_live(self) -> bool:
        return self.revoked_at is None and self.expires_at > timezone.now()
