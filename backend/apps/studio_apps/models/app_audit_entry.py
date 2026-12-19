"""`AppAuditEntry`: one thing an installed app did, or that was done to it, for its workspace's admins to look
back on."""

from __future__ import annotations

from django.conf import settings
from django.core.serializers.json import DjangoJSONEncoder
from django.db import models

from apps.studio_apps.models.enums.app_audit_action import AppAuditAction
from apps.studio_apps.models.enums.app_audit_outcome import AppAuditOutcome
from utils.models import BaseModel

__all__ = ['AppAuditEntry']


class AppAuditEntry(BaseModel):
    """Kept 180 days. A read keeps only a summary, such as how many rows it was given, never the data itself."""

    installation = models.ForeignKey('studio_apps.AppInstallation', on_delete=models.CASCADE, related_name='audit')
    #: The version it ran at the time; a later update does not rewrite what an earlier one did.
    app_version = models.ForeignKey(
        'studio_apps.AppVersion', on_delete=models.SET_NULL, null=True, blank=True, related_name='+'
    )
    #: Who it acted for, or the admin who changed it; none for an event or a system change.
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+'
    )
    project = models.ForeignKey('projects.Project', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    action = models.CharField(max_length=24, choices=AppAuditAction.choices)
    outcome = models.CharField(max_length=12, choices=AppAuditOutcome.choices, default=AppAuditOutcome.DONE)
    #: What it called, such as `PATCH tickets/42/` or a tool's name.
    target = models.CharField(max_length=200, blank=True, default='')
    #: What it changed, or a summary of what it read.
    details = models.JSONField(default=dict, blank=True, encoder=DjangoJSONEncoder)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['installation', '-created_at'], name='app_audit_by_installation'),
            models.Index(fields=['created_at'], name='app_audit_by_age'),
        ]

    def __str__(self) -> str:
        return f'{self.action} {self.target}'.strip()
