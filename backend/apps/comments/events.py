"""Realtime events this app publishes. See `apps.realtime.events`."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, ClassVar

from apps.realtime.events import RealtimeEvent
from apps.realtime.streams import Stream


@dataclass(frozen=True)
class _SubjectEvent(RealtimeEvent):
    project_id: str
    subject_type: str
    subject_type_id: int
    subject_id: str

    @property
    def key(self) -> str:
        return self.project_id

    def _subject(self) -> dict[str, Any]:
        return {
            'subject_type': self.subject_type,
            'subject_type_id': self.subject_type_id,
            'subject_id': self.subject_id,
        }


@dataclass(frozen=True)
class CommentCreated(_SubjectEvent):
    stream: ClassVar[Stream] = Stream.PROJECT
    type: ClassVar[str] = 'comment.created'

    comment_id: str = ''
    author_user_id: str | None = None
    author_agent_slug: str | None = None
    occurred_at: str | None = None

    def payload(self) -> dict[str, Any]:
        return {
            'comment_id': self.comment_id,
            **self._subject(),
            'author_user_id': self.author_user_id,
            'author_agent_slug': self.author_agent_slug,
            'occurred_at': self.occurred_at,
        }


@dataclass(frozen=True)
class _AgentTypingEvent(_SubjectEvent):
    triggering_comment_id: str = ''
    agent: dict = field(default_factory=dict)

    def payload(self) -> dict[str, Any]:
        return {
            'triggering_comment_id': self.triggering_comment_id,
            **self._subject(),
            'agent': self.agent,
        }


@dataclass(frozen=True)
class CommentAgentTypingStarted(_AgentTypingEvent):
    stream: ClassVar[Stream] = Stream.PROJECT
    type: ClassVar[str] = 'comment.agent_typing_started'


@dataclass(frozen=True)
class CommentAgentTypingStopped(_AgentTypingEvent):
    stream: ClassVar[Stream] = Stream.PROJECT
    type: ClassVar[str] = 'comment.agent_typing_stopped'

    reason: str = ''

    def payload(self) -> dict[str, Any]:
        return {**super().payload(), 'reason': self.reason}
