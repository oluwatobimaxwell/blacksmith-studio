"""`SessionDraft` — what the studio's new chat held before its first message made it."""

from __future__ import annotations

from dataclasses import dataclass, field
from uuid import UUID

__all__ = ['SessionDraft']


@dataclass(frozen=True)
class SessionDraft:
    #: The id the studio showed it with; None for a chat started without a draft.
    id: UUID | None = None
    #: The branch its work starts from; '' for the repository's default.
    base_branch: str = ''
    #: The Studio apps it works on too.
    app_ids: tuple[UUID, ...] = field(default_factory=tuple)
