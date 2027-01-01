"""`StudioContext` — what a studio tool works from, on either surface: who it acts for, the project, the ticket or
chat it is called from, and what the person holds. Plain data, filled in by the surface that runs the tool."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

from studio.agent.tools.base.surface import Surface

__all__ = ['StudioContext']


@dataclass(frozen=True)
class StudioContext:
    #: The person the agent acts for.
    user: Any
    #: The open project, if any.
    project: Any
    surface: Surface
    #: Whether the person holds a capability on the project (`can_manage_sprints`, ...).
    holds: Callable[[str], bool] = field(default=lambda capability: False, repr=False)
    #: An agent's name, from its slug.
    agent_name: Callable[[str], str] = field(default=str.capitalize, repr=False)
    #: How an agent, by its slug, signs a review it publishes on a pull request.
    review_header: Callable[[str], str] = field(default=lambda slug: '', repr=False)
    #: The ticket the chat is about, if any.
    task: Any = None
    #: In a studio chat, the ticket the stage turn under way was asked about (the reviewer reviewing it there), if any.
    #: The chat stays the subject: its checklist and branch are still the chat's.
    asked_ticket: Any = None
    #: The studio chat (project session) the call comes from, if any.
    session: Any = None
    #: The plain chat the call comes from, if any.
    conversation: Any = None
    #: The agent run and message whose tool calls are being run, on the plain chat.
    run: Any = None
    message: Any = None
    #: The voice call the tool is called on, if any.
    call_id: str = ''
    #: The agent speaking, for the audit trail.
    agent_slug: str = ''
    #: The code session's turn under way, whose `flow` says what Flow asked of it (`StageTurn`); None elsewhere.
    turn: Any = None
    #: The page the person's latest message was sent from; empty when it was sent from none.
    latest_view: dict[str, Any] = field(default_factory=dict)

    @property
    def subject(self) -> Any:
        """What the chat's work is about: its ticket, else its studio chat; None in a plain chat about neither."""
        return self.task if self.task is not None else self.session

    @property
    def ticket(self) -> Any:
        """The ticket a ticket-only tool works on: the chat's own, else the one its stage turn was asked about."""
        return self.task if self.task is not None else self.asked_ticket

    @property
    def what(self) -> str:
        """The subject, as the agent is told it."""
        return 'ticket' if self.task is not None else 'chat'
