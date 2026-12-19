"""`AppEventDelivery` — sending an installation's waiting events to its backend."""

from __future__ import annotations

import json
import logging
from typing import ClassVar
from uuid import UUID

from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction

from apps.studio_apps.models import AppBackend, AppEvent, BackendState
from apps.studio_apps.proxying import AppServerTooLarge, AppServerUnreached, BackendLinks, BackendRequest

logger = logging.getLogger(__name__)

__all__ = ['AppEventDelivery']


class AppEventDelivery:
    """Each event is posted as JSON to the backend's `/studio/events`, oldest first, and deleted once it answers with
    a 2xx. One it refuses waits for the next try while the rest go on; when it cannot be reached, all wait. Each is
    tried for a day. One delivery per backend at a time, so none is sent twice at once: another finds it busy and
    leaves the events to it. Run where the sandbox network is reachable."""

    PATH: ClassVar[str] = 'studio/events'
    TIMEOUT_SECONDS: ClassVar[int] = 5
    #: Sent per run; a run that leaves some is run again.
    BATCH: ClassVar[int] = 10

    @staticmethod
    def schedule(installation_id: UUID | str) -> None:
        """A delivery to its backend, once the change that called this is saved."""
        from apps.studio_apps.tasks import deliver_app_events

        installation_id = str(installation_id)
        transaction.on_commit(lambda: deliver_app_events.delay(installation_id=installation_id))

    def deliver(self, installation_id: UUID | str) -> bool:
        """Sends what is waiting, if the backend is running and free; whether any is still waiting."""
        waiting = AppEvent.objects.waiting().filter(installation_id=installation_id).select_related('installation')
        with transaction.atomic():
            backend = (
                AppBackend.objects.select_for_update(skip_locked=True)
                .filter(installation_id=installation_id, state=BackendState.RUNNING)
                .exclude(endpoint='')
                .select_related('installation__app')
                .first()
            )
            if backend is not None:
                for event in waiting[: self.BATCH]:
                    if not self._send(backend, event):
                        break
        return waiting.exists()

    def deliver_waiting(self) -> dict[str, int]:
        """Lets go of events past their day, and has each running backend with some waiting sent them."""
        expired, _ = AppEvent.objects.expired().delete()
        installations = list(
            AppEvent.objects.waiting()
            .filter(installation__backend__state=BackendState.RUNNING)
            .order_by()
            .values_list('installation_id', flat=True)
            .distinct()
        )
        for installation_id in installations:
            self.schedule(installation_id)
        return {'expired': expired, 'scheduled': len(installations)}

    def _send(self, backend: AppBackend, event: AppEvent) -> bool:
        """Whether to go on to the next event: it was taken, or refused by a backend that can be reached."""
        try:
            answer = BackendLinks.of(backend).send(
                backend,
                BackendRequest(
                    method='POST',
                    path=self.PATH,
                    timeout=self.TIMEOUT_SECONDS,
                    headers={
                        'Content-Type': 'application/json',
                        'X-Studio-Event': event.kind,
                        'X-Studio-Delivery': str(event.pk),
                    },
                    body=json.dumps(event.body(), cls=DjangoJSONEncoder).encode(),
                ),
            )
        except (AppServerUnreached, AppServerTooLarge) as exc:
            logger.info('app event %s: backend %s not reached: %s', event.pk, backend.pk, exc)
            return False
        if 200 <= answer.status < 300:
            event.delete()
        else:
            logger.info('app event %s: backend %s answered %s', event.pk, backend.pk, answer.status)
        return True
