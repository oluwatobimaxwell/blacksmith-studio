from __future__ import annotations

from apps.sprints.models import TaskStatus
from apps.sprints.services.exceptions import TaskMutationError


class StageFull(TaskMutationError):
    """A stage at its limit: names it, its count and the tickets that would free a place."""

    CODE = 'stage_full'
    STATUS = 409

    def __init__(self, *, stage: str, count: int, limit: int, tickets: list[str]) -> None:
        label = TaskStatus(stage).label
        finish = f' Finish one of these first: {", ".join(tickets)}.' if tickets else ''
        super().__init__(f'{label} is full, with {count} of {limit}.{finish}')
        self.stage = stage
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
