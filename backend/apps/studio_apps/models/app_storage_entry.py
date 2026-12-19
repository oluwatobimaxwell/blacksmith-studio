"""`AppStorageEntry` — one key an app's backend keeps in Studio, per installation."""

from __future__ import annotations

from typing import ClassVar

from django.db import models

from utils.models import BaseModel

__all__ = ['AppStorageEntry']


class AppStorageEntry(BaseModel):
    """A JSON value under a key the app chooses. The installation's, whichever of its projects it is about: an app
    namespaces its own keys."""

    installation = models.ForeignKey(
        'studio_apps.AppInstallation', on_delete=models.CASCADE, related_name='storage_entries'
    )
    KEY_LENGTH: ClassVar[int] = 200

    key = models.CharField(max_length=KEY_LENGTH)
    value = models.JSONField()
    #: The value's size as JSON, in bytes, counted against the installation's room.
    size = models.PositiveIntegerField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=['installation', 'key'], name='unique_app_storage_key')]
        ordering = ['key']

    def __str__(self) -> str:
        return f'{self.installation_id}:{self.key}'
