"""`ArtifactEvents` — an artifact created, changed or deleted."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from apps.studio_apps.events.data_events import DataEvents
from apps.studio_apps.models.enums.app_event_kind import AppEventKind
from apps.studio_apps.models.enums.data_area import DataArea

__all__ = ['ArtifactEvents']


class ArtifactEvents(DataEvents):
    area = DataArea.ARTIFACTS
    sender = 'projects.ProjectDocument'
    serializer = 'apps.studio_apps.serializers.api.AppArtifactSerializer'
    created = AppEventKind.ARTIFACT_CREATED
    updated = AppEventKind.ARTIFACT_UPDATED
    deleted = AppEventKind.ARTIFACT_DELETED

    def project_id_of(self, instance: Any) -> UUID | None:
        return instance.project_id
