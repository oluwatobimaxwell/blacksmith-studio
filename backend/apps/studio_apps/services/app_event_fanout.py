"""`AppEventFanout` — the one place events for apps' backends are made."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from apps.projects.models import Project
from apps.studio_apps.events.data_events import DataEvents
from apps.studio_apps.grants import AppGrant
from apps.studio_apps.models import AppEvent, AppInstallation, DataAccess
from apps.studio_apps.services.app_event_delivery import AppEventDelivery

__all__ = ['AppEventFanout']


class AppEventFanout:
    """What happens to an installation is sent to its backend, if its version has one. A change to a data area is sent
    to every backend whose app is on for the project, lists the area in its manifest's `events` and is granted to read
    it. Events tell; they carry no token, so a backend acts on one only through a person's screen."""

    def data_saved(self, source: DataEvents, kind: str, pk: Any) -> None:
        """Run once the save is committed; costs one query when no app wants the area."""
        if not AppInstallation.objects.sent_events_of(source.area).exists():
            return
        instance = source.load(pk)
        if instance is None:
            return
        project_id = source.project_id_of(instance)
        installations = self._subscribed(source.area, project_id)
        if installations:
            self._fan_out(installations, kind, project_id, source.data_of(instance))

    def data_deleted(self, source: DataEvents, project_id: UUID | None, pk: Any) -> None:
        self._fan_out(self._subscribed(source.area, project_id), source.deleted, project_id, {'id': str(pk)})

    @staticmethod
    def _subscribed(area: str, project_id: UUID | None) -> list[AppInstallation]:
        """None for a project deleted with the change."""
        project = Project.objects.filter(pk=project_id).first() if project_id else None
        if project is None:
            return []
        installations = AppInstallation.objects.on_for(project).sent_events_of(area).only('pk', 'granted')
        return [each for each in installations if AppGrant.allows(each.granted, area, DataAccess.READ)]

    @staticmethod
    def _fan_out(installations: list[AppInstallation], kind: str, project_id: Any, data: dict[str, Any]) -> None:
        AppEvent.objects.bulk_create(
            [AppEvent(installation=each, kind=kind, project_id=project_id, data=data) for each in installations]
        )
        for each in installations:
            AppEventDelivery.schedule(each.pk)

    @staticmethod
    def lifecycle(installation: AppInstallation, kind: str, data: dict[str, Any]) -> None:
        """What happened to the installation itself; `AppLifecycle` decides what."""
        if installation.version and installation.version.declared.server:
            AppEvent.objects.create(installation=installation, kind=kind, data=data)
            AppEventDelivery.schedule(installation.pk)
