"""`AppEmail` — one email an app sent with Studio's mail, to one address."""

from __future__ import annotations

from typing import ClassVar

from django.conf import settings
from django.db import models

from apps.studio_apps.models.enums.app_email_state import AppEmailState
from utils.models import BaseModel

__all__ = ['AppEmail']


class AppEmail(BaseModel):
    """A row per address: each is sent, refused or failed on its own, and counts on its own against the caps. What it
    said is kept so the mail worker can send it and the workspace can see what its apps sent."""

    SUBJECT_LENGTH: ClassVar[int] = 150
    TEXT_LENGTH: ClassVar[int] = 10_000
    ACTION_LABEL_LENGTH: ClassVar[int] = 40
    KEY_LENGTH: ClassVar[int] = 100

    installation = models.ForeignKey('studio_apps.AppInstallation', on_delete=models.CASCADE, related_name='emails')
    #: The person it was sent as; none when the app's own backend sent it.
    sent_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+')
    #: Lower-cased, so the caps and unsubscribes match however the app wrote it.
    to_address = models.EmailField()
    subject = models.CharField(max_length=SUBJECT_LENGTH)
    text = models.TextField(max_length=TEXT_LENGTH)
    action_label = models.CharField(max_length=ACTION_LABEL_LENGTH, blank=True)
    action_url = models.URLField(max_length=500, blank=True)
    #: The app's own name for this send, so asking again sends nothing twice.
    key = models.CharField(max_length=KEY_LENGTH, blank=True)
    state = models.CharField(max_length=12, choices=AppEmailState.choices, default=AppEmailState.QUEUED)
    error = models.CharField(max_length=500, blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['installation', 'key', 'to_address'],
                condition=~models.Q(key=''),
                name='app_email_key_once_per_address',
            )
        ]
        indexes = [models.Index(fields=['installation', 'created_at'], name='app_email_by_installation')]
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.installation_id} to {self.to_address}: {self.state}'
