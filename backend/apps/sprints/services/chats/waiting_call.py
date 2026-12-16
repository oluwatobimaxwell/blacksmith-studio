"""`WaitingCall` — the call the agent's reply waits on the developer for, read off the run's trail: a question it
asked, or a plan it presented. Says which answers fit it."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['WaitingCall']


@dataclass(frozen=True)
class WaitingCall:
    kind: str

    #: What each kind of call takes, beside a skip, which any takes.
    TAKES = {'ask': ('answers',), 'plan': ('approve', 'note')}

    @classmethod
    def find(cls, run_id: Any, ref: str) -> 'WaitingCall | None':
        from apps.sprints.services.task_work.run_trail_archive import RunTrailArchive

        for step in RunTrailArchive().live(run_id):
            if step['ref'] == ref and step['kind'] in cls.TAKES:
                return cls(step['kind'])
        return None

    def fits(self, body: dict) -> bool:
        return 'skip' in body or any(key in body for key in self.TAKES[self.kind])
