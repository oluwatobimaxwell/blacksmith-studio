"""`AgentSession` — the session a teammate keeps on a ticket."""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from services.developer.sessions.transcript_access import TranscriptAccess

if TYPE_CHECKING:
    from apps.sprints.models import TaskRun

__all__ = ['AgentSession']

_NAMESPACE = uuid.UUID('6f1d8a52-3c2e-4b7a-9d0e-5a4c1b2e7f90')


@dataclass(frozen=True)
class AgentSession:
    id: str

    @classmethod
    def of(cls, task_id: Any, agent_slug: str) -> 'AgentSession':
        """Derived rather than stored, so every run on the ticket names the
        same session without asking what the last one ended in."""
        return cls(id=str(uuid.uuid5(_NAMESPACE, f'{task_id}:{agent_slug}')))

    @classmethod
    def for_run(cls, run: 'TaskRun | None') -> 'AgentSession | None':
        if run is None or not run.agent_slug:
            return None
        # A ticket's chat keeps its own transcript; a project session's is its own.
        key = run.chat.session_key if run.chat_id else (run.task_id or f'session:{run.session_id}')
        return cls.of(key, run.agent_slug)

    def handoff(self, access: TranscriptAccess | None = None) -> dict | None:
        """What the sidecar is sent for this run, made as the run starts: the
        transcript is merged and the grant signed then, so both are fresh."""
        return (access or TranscriptAccess()).grant(self.id)
