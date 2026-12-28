"""`ActorContext` — who triggered a sprint/task mutation and where from.

Every service method takes one. The user is always the authenticated
caller; the agent slug is set when the mutation came through a tool
call (the user's still the actor, the agent is the deputy). Source
ids point at the chat conversation or voice call that produced the
turn — both nullable so HTTP-direct mutations (e.g. a manual PATCH
from the UI) leave them blank.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any
from uuid import UUID

from apps.users.models import CustomUser


@dataclass(frozen=True)
class ActorContext:
    user: CustomUser
    agent_slug: str = ''
    source_conversation_id: UUID | None = None
    source_call_id: UUID | None = None
    #: The code session's turn the change came from (a `TaskRun`), whose `flow` says which stage agent took it; None
    #: for a person, a plain chat or a call.
    turn: Any = None


class HumanActorRejected(Exception):
    """A human tried to drive an agent-only mutation. Lives next to
    `ActorContext` so any service that takes one can import + raise it
    without pulling an app-specific exception hierarchy."""
