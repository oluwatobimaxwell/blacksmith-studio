"""`SessionWork` — a chat with no ticket as the writer reads a ticket: its title, brief, code and branch."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession

__all__ = ['SessionWork']


@dataclass(frozen=True)
class SessionWork:
    title: str
    description: str
    code: str
    github_branch: str

    @classmethod
    def of(cls, session: 'ProjectSession') -> 'SessionWork':
        """Its branch, once it has pushed one; until then a name of its own, so two people's sessions never share."""
        from apps.sprints.services.chats.session_kinds import SessionKinds

        kind = SessionKinds.of(session.kind)
        branch = session.branch or f'{kind.branch_prefix}/{str(session.pk)[:8]}'
        return cls(title=session.title or kind.title, description='', code='', github_branch=branch)

    @classmethod
    def for_subject(cls, subject) -> object:
        """What the writer reads of a ticket or a project session: the ticket itself, or the session as one."""
        from apps.sprints.models import Task

        return subject if isinstance(subject, Task) else cls.of(subject)
