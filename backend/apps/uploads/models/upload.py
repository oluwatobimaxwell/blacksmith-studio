"""`Upload` — one grant to put one file in the bucket."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.uploads.enums import UploadPurpose, UploadState

__all__ = ['Upload']


class Upload(BaseModel):
    """Who may put what where, until when. The file itself goes from the
    browser to the bucket; this is what it is checked against on attach."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='+')
    purpose = models.CharField(max_length=24, choices=UploadPurpose.choices)
    #: The record the file is for, as its purpose names it.
    owner_id = models.CharField(max_length=64)
    #: Where it goes in the bucket. Chosen here, never by the client.
    key = models.CharField(max_length=512, unique=True)
    name = models.CharField(max_length=255)
    content_type = models.CharField(max_length=128)
    size = models.PositiveBigIntegerField()
    state = models.CharField(max_length=12, choices=UploadState.choices, default=UploadState.GRANTED)
    #: When an upload still not attached is taken for abandoned and swept.
    expires_at = models.DateTimeField()

    class Meta:
        indexes = [models.Index(fields=['state', 'expires_at'])]

    def __str__(self) -> str:
        return self.key
