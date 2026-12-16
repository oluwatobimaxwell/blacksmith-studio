"""`MachineWatch` — a working sandbox's CPU and memory, read every few seconds."""

from __future__ import annotations

import logging
import threading
from typing import TYPE_CHECKING, ClassVar

from django.conf import settings
from django.db import connections

from apps.sandboxes.services.machine_reading import MachineReading
from apps.sandboxes.services.subject import kept_for

if TYPE_CHECKING:
    from apps.sandboxes.models import Sandbox

__all__ = ['MachineWatch']

logger = logging.getLogger(__name__)


class MachineWatch:
    """Watched by the worker whose run holds the lease, on a thread beside
    the run, from the lease opening to it closing. A sandbox kept idle
    between runs is not read: nothing is working in it."""

    _stops: ClassVar[dict[str, threading.Event]] = {}
    _lock: ClassVar[threading.Lock] = threading.Lock()

    def start(self, record: 'Sandbox') -> None:
        seconds = settings.SANDBOX_WATCH_SECONDS
        if not seconds or record.task_id is None or not record.container_id:
            return
        key = str(record.pk)
        with self._lock:
            if key in self._stops:
                return
            stop = self._stops[key] = threading.Event()
        threading.Thread(
            target=self._watch, args=(record, seconds, stop),
            name=f'watch-{record.container_name}', daemon=True,
        ).start()

    def stop(self, sandbox_id: object) -> None:
        with self._lock:
            stop = self._stops.pop(str(sandbox_id), None)
        if stop is not None:
            stop.set()

    @staticmethod
    def _watch(record: 'Sandbox', seconds: int, stop: threading.Event) -> None:
        from services.developer.container import ContainerEngine, ContainerError, ContainerHandle

        engine = ContainerEngine.default()
        handle = ContainerHandle(id=record.container_id, name=record.container_name)
        reading = MachineReading()
        owner_ids = kept_for(record.task_id, record.session_id)
        try:
            while not stop.is_set():
                try:
                    stats = engine.stats(handle)
                except ContainerError:
                    logger.debug('sandbox: could not read %s', record.container_name, exc_info=True)
                else:
                    reading.send(
                        sandbox_id=str(record.pk), kept_for=owner_ids, project_id=str(record.project_id), stats=stats,
                    )
                stop.wait(seconds)
        finally:
            # Sending opens this thread's own database connection.
            connections.close_all()
