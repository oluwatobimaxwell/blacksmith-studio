"""`AppSource` — one saved archive of an app's source, as it is built in Studio (docs/app-builder.md)."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

__all__ = ['AppSource']


class AppSource(BaseModel):
    """The newest is the app's source. The archive is the workspace's, kept by its key rather than the upload that put
    it, so it outlives the person who saved it. A restore saves an older one's archive again as the newest, so two may
    share a key; the archive goes when the last of them does."""

    app = models.ForeignKey('studio_apps.App', on_delete=models.CASCADE, related_name='sources')
    #: Where the archive is kept in the bucket.
    key = models.CharField(max_length=512)
    size = models.BigIntegerField()
    #: The commit of the build's tree it was packed from, so a tree that has not changed is not saved again; '' for
    #: one saved some other way.
    commit = models.CharField(max_length=40, blank=True, default='')
    saved_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name='+')
    #: The save this one brought back, for a restore.
    restored_from = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL, related_name='+')

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['app', '-created_at'])]

    def __str__(self) -> str:
        return f'{self.app_id} {self.created_at:%Y-%m-%d %H:%M}'
