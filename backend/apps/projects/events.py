"""Realtime events this app publishes. See `apps.realtime.events`.

One event, and unlike every other event in this codebase it carries
its content rather than an id to refetch. That rule exists so a
dropped event costs staleness rather than a wrong cache — but a
console has no cache and nothing to refetch, and re-reading five
hundred lines to learn one would be absurd. A dropped line costs a gap
in a console nobody will read twice, which is the cheapest failure
here rather than the most expensive.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, ClassVar

from apps.realtime.events import RealtimeEvent
from apps.realtime.streams import Stream

__all__ = ['JobLogAppended']


@dataclass(frozen=True)
class JobLogAppended(RealtimeEvent):
    """A long job printed something, or ended.

    Addressed to the project rather than to whoever started it: a
    teammate watching the same screen is watching the same job.
    """

    stream: ClassVar[Stream] = Stream.PROJECT
    type: ClassVar[str] = 'job.log'

    project_id: str
    kind: str
    #: One line of console output. Empty on the event that only
    #: reports a state change.
    line: str = ''
    #: `running`, `done` or `failed`. Empty while lines are flowing.
    state: str = ''
    reason: str = ''

    @property
    def key(self) -> str:
        return self.project_id

    def payload(self) -> dict[str, Any]:
        return {
            'project_id': self.project_id,
            'kind': self.kind,
            'line': self.line,
            'state': self.state,
            'reason': self.reason,
        }
