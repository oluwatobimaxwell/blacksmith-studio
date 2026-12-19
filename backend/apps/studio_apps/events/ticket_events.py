"""`TicketEvents` — a ticket created, changed or deleted."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from django.core.exceptions import ObjectDoesNotExist

from apps.studio_apps.events.data_events import DataEvents
from apps.studio_apps.models.enums.app_event_kind import AppEventKind
from apps.studio_apps.models.enums.data_area import DataArea

__all__ = ['TicketEvents']


class TicketEvents(DataEvents):
    area = DataArea.TICKETS
    sender = 'sprints.Task'
    serializer = 'apps.studio_apps.serializers.api.AppTicketSerializer'
    related = ('sprint',)
    created = AppEventKind.TICKET_CREATED
    updated = AppEventKind.TICKET_UPDATED
    deleted = AppEventKind.TICKET_DELETED

    def project_id_of(self, instance: Any) -> UUID | None:
        try:
            return instance.sprint.project_id
        except ObjectDoesNotExist:
            return None
