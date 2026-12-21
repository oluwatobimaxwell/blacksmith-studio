"""`AppPublish` — one press of Publish on an app built in Studio: its save built in a build box and installed as a new
version (docs/app-builder.md)."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.studio_apps.models.enums import AppPublishState
from utils.models import BaseModel

__all__ = ['AppPublish']


class AppPublish(BaseModel):
    """One building at a time per app. Kept after, so the app's page shows how the last one went."""

    app = models.ForeignKey('studio_apps.App', on_delete=models.CASCADE, related_name='publishes')
    version = models.CharField(max_length=40)
    state = models.CharField(max_length=16, choices=AppPublishState.choices, default=AppPublishState.BUILDING)
    #: Why it was refused, for the admin; '' otherwise.
    message = models.CharField(max_length=500, blank=True, default='')
    by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name='+')
    #: The save Publish was pressed on: the one built, refused if another came in meanwhile.
    source = models.ForeignKey('studio_apps.AppSource', null=True, on_delete=models.SET_NULL, related_name='+')
    #: When a worker took it up: its lease runs from here; before, it waits in the queue.
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['app'], condition=models.Q(state='building'), name='one_app_publish_building'
            )
        ]

    def __str__(self) -> str:
        return f'{self.app_id} {self.version} {self.state}'
