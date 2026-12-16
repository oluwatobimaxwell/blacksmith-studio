"""One past project, summarised for the EM's prompt and tool."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class ProjectHistoryEntry:
    id: str
    name: str
    archetype: str
    specialization: str
    status: str
    level: int | None
    """The person's membership level on this project. Never
    `Project.level`, which is a calibration reference that defaults to
    1 and says nothing about the person."""
    starting_level: str | None
    """The starting level the person accepted on this project, if any."""
    started_at: str
    last_active_at: str | None
    repo_full_name: str

    def as_dict(self) -> dict[str, Any]:
        return {
            'id': self.id,
            'name': self.name,
            'archetype': self.archetype,
            'specialization': self.specialization,
            'status': self.status,
            'level': self.level,
            'starting_level': self.starting_level,
            'started_at': self.started_at,
            'last_active_at': self.last_active_at,
            'repo_full_name': self.repo_full_name,
        }
