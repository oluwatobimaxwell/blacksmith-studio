"""`NoRoom` — a stage's room rule refusing a ticket. The stage holds the ticket in its queue (`StageQueue`) and lets it
in once there is room, so the refusal says where the ticket waits."""

from __future__ import annotations

from typing import ClassVar

from apps.sprints.models import TaskStatus
from apps.sprints.services.exceptions import TaskMutationError
from humanize import ordinal

__all__ = ['NoRoom']


class NoRoom(TaskMutationError):
    STATUS = 409
    #: The stage itself is full, so no ticket behind this one gets in either. False for a refusal that is the ticket's
    #: own, such as its owner's share, where the next ticket in the queue may still go in.
    FILLS_STAGE: ClassVar[bool] = True

    def __init__(self, said: str, *, stage: str, source: str = '') -> None:
        super().__init__(said)
        self.stage = stage
        #: The status the refused move was made from: the ticket is held only while it is still there.
        self.source = source

    def waits(self, place: int) -> None:
        """The refusal once the stage holds the ticket: where it waits."""
        self.said = f'{self.said} It waits for room in {TaskStatus(self.stage).label}, {ordinal(place)} in line.'
