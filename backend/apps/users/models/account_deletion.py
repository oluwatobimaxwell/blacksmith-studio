"""`AccountDeletion` — an account set to be erased, and when."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

__all__ = ['AccountDeletion']


class AccountDeletion(BaseModel):
    """One per person. While `erased_at` is empty the account is leaving: it receives nothing and is erased at
    `scheduled_for` unless they sign in first, which deletes this row. Once erased the row stays as the record."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='account_deletion')
    scheduled_for = models.DateTimeField(db_index=True)
    erased_at = models.DateTimeField(null=True, blank=True)

    def __str__(self) -> str:
        return f'AccountDeletion(user={self.user_id}, scheduled_for={self.scheduled_for:%Y-%m-%d})'
