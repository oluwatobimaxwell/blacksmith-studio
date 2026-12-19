"""`DataEventReceiver` — what turns one data area's saves and deletes into events, once they are saved."""

from __future__ import annotations

from typing import Any

from django.db import transaction
from django.db.models.signals import post_delete, post_save

from apps.studio_apps.events.data_events import DataEvents

__all__ = ['DataEventReceiver']


class DataEventReceiver:
    """A receiver rather than a call in each writer, because a ticket or an artifact changes through many doors: the
    API, the agent, the admin, a shell. A change only becomes events once it is saved, so a rolled-back one makes
    none, a failure making them never fails the change, and the writer's transaction holds only the row's id."""

    def __init__(self, source: DataEvents) -> None:
        self._source = source

    def connect(self) -> None:
        uid = f'studio_apps.events.{self._source.area}'
        post_save.connect(self.saved, sender=self._source.sender, weak=False, dispatch_uid=f'{uid}.saved')
        post_delete.connect(self.deleted, sender=self._source.sender, weak=False, dispatch_uid=f'{uid}.deleted')

    def saved(self, sender: Any, instance: Any, created: bool = False, raw: bool = False, **kwargs: Any) -> None:
        if raw:
            return
        kind = self._source.created if created else self._source.updated
        pk = instance.pk
        transaction.on_commit(lambda: self._fanout().data_saved(self._source, kind, pk), robust=True)

    def deleted(self, sender: Any, instance: Any, **kwargs: Any) -> None:
        project_id = self._source.project_id_of(instance)
        pk = instance.pk
        transaction.on_commit(lambda: self._fanout().data_deleted(self._source, project_id, pk), robust=True)

    @staticmethod
    def _fanout() -> Any:
        from apps.studio_apps.services.app_event_fanout import AppEventFanout

        return AppEventFanout()
