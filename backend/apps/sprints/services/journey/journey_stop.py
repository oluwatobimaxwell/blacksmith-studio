"""`JourneyStop` — one stop on a blueprint project's road."""

from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.utils.enums import JourneyStopKind

__all__ = ['JourneyStop']


@dataclass(frozen=True)
class JourneyStop:
    sprint: object
    kind: JourneyStopKind
    is_done: bool

    def waiting_on(self) -> str:
        """What finishing this stop takes, said after "opens once"."""
        number = self.sprint.number
        if self.kind == JourneyStopKind.STAGE:
            return f"sprint {number}'s tasks are done"
        return f'the sprint {number} {self.kind.label.lower()} is held'
