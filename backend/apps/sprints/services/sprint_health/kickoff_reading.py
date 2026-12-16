"""`KickoffReading` — what became of a sprint's kickoff."""

from __future__ import annotations

from apps.ai.models import CallStatus

from apps.sprints.models import Sprint
from apps.sprints.utils.enums import KickoffState

__all__ = ['KickoffReading']


class KickoffReading:
    """A kickoff call held or under way counts as held; a missed or failed
    one as missed, until a new one is scheduled in its place."""

    STATES = {
        CallStatus.SCHEDULED: KickoffState.SCHEDULED,
        CallStatus.IN_PROGRESS: KickoffState.HELD,
        CallStatus.COMPLETED: KickoffState.HELD,
        CallStatus.MISSED: KickoffState.MISSED,
        CallStatus.FAILED: KickoffState.MISSED,
    }

    @classmethod
    def of(cls, sprint: Sprint) -> str:
        call = sprint.kickoff_call
        if call is None:
            return KickoffState.NONE
        return cls.STATES.get(call.status, KickoffState.NONE)
