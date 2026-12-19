"""`AppEvent` — something that happened, waiting to be delivered to an installation's hosted backend."""

from __future__ import annotations

from typing import Any

from django.core.serializers.json import DjangoJSONEncoder
from django.db import models

from utils.models import BaseModel

from apps.studio_apps.models.app_event_queryset import AppEventQuerySet
from apps.studio_apps.models.enums.app_event_kind import AppEventKind

__all__ = ['AppEvent']


class AppEvent(BaseModel):
    """Kept in the same save as what it tells of, so none is lost to a crash between the two, and deleted once the
    backend takes it, or once it has been tried for a day."""

    installation = models.ForeignKey('studio_apps.AppInstallation', on_delete=models.CASCADE, related_name='events')
    kind = models.CharField(max_length=32, choices=AppEventKind.choices)
    #: The project it happened in, if any; not a key, so a project deleted in the same save takes none of these with it.
    project_id = models.UUIDField(null=True, blank=True)
    data = models.JSONField(default=dict, encoder=DjangoJSONEncoder)

    objects = AppEventQuerySet.as_manager()

    class Meta:
        indexes = [models.Index(fields=['installation', 'created_at'], name='app_event_waiting')]

    def __str__(self) -> str:
        return f'{self.kind} for {self.installation_id}'

    def body(self) -> dict[str, Any]:
        """What the backend is sent; load its installation with it."""
        return {
            'id': str(self.pk),
            'type': self.kind,
            'occurred_at': self.created_at.isoformat(),
            'installation_id': str(self.installation_id),
            'workspace_id': str(self.installation.organization_id),
            'project_id': str(self.project_id) if self.project_id else None,
            'data': self.data,
        }
