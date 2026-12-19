"""`AppFile` — one file an app's backend keeps in the bucket, per installation."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.studio_apps.models.enums.app_file_state import AppFileState

__all__ = ['AppFile']


class AppFile(BaseModel):
    """Put and read by the backend straight from the bucket, by links Studio signs; Studio never carries the bytes."""

    installation = models.ForeignKey('studio_apps.AppInstallation', on_delete=models.CASCADE, related_name='files')
    name = models.CharField(max_length=255)
    content_type = models.CharField(max_length=128)
    size = models.PositiveBigIntegerField()
    state = models.CharField(max_length=12, choices=AppFileState.choices, default=AppFileState.GRANTED)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['state', 'created_at'])]

    def __str__(self) -> str:
        return self.key

    @property
    def key(self) -> str:
        """Where it is in the bucket, chosen by Studio."""
        return f'app_files/{self.installation_id}/{self.pk}'
