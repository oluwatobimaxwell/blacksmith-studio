from __future__ import annotations

from apps.sprints.flow.services.no_room import NoRoom
from apps.sprints.models import TaskStatus


class StageFull(NoRoom):
    """A stage at its limit: names it, its count and the tickets that would free a place."""

    CODE = 'stage_full'

    def __init__(self, *, stage: str, count: int, limit: int, tickets: list[str], source: str = '') -> None:
        label = TaskStatus(stage).label
        finish = f' Finish one of these first: {", ".join(tickets)}.' if tickets else ''
        super().__init__(f'{label} is full, with {count} of {limit}.{finish}', stage=stage, source=source)
        self.count = count
        self.limit = limit
        self.tickets = tickets

    def detail(self) -> dict:
        return {
            'detail': self.said,
            'code': self.CODE,
            'stage': self.stage,
            'count': self.count,
            'limit': self.limit,
            'tickets': self.tickets,
        }
