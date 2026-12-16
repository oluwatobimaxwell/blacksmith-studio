"""What a conversation is *about*, when it is about one piece of work.

A conversation with the EM about sprint 3 and one about sprint 4 are
different conversations, but they are the same kind, on the same
project, between the same two participants. Nothing in the roster
separates them — so the thing they are about has to be part of the
identity `get_or_create` matches on, and part of the row it writes.

That cuts both ways, and the second half is the one that bites: a
lookup with no scope must exclude the scoped threads. Without it, the
plain DM with the EM would resolve to whichever sprint thread happened
to be found first, and every sprint page in the project would open the
same conversation as the DM list.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.ai.models import Conversation


@dataclass(frozen=True)
class ConversationScope:
    """The work a thread belongs to, or the absence of any. A product extends it for what it adds."""

    sprint: Any = None
    task: Any = None

    @property
    def filters(self) -> dict[str, Any]:
        """Narrows a lookup to threads about exactly this work.

        `isnull` on both sides when unscoped rather than an empty dict:
        "the DM about nothing in particular" is a specific thread, not
        "any of them".
        """
        if self.task is not None:
            return {'task': self.task, 'sprint__isnull': True}
        if self.sprint is not None:
            return {'sprint': self.sprint, 'task__isnull': True}
        return {'sprint__isnull': True, 'task__isnull': True}

    @property
    def is_scoped(self) -> bool:
        return self.sprint is not None or self.task is not None

    @property
    def title(self) -> str:
        """A name the reader can recognise in a list, derived here so
        every entry point tells the same story."""
        if self.task is not None:
            label = getattr(self.task, 'code', '') or self.task.title
            return f'About {label}'[:200]
        if self.sprint is not None:
            label = getattr(self.sprint, 'code', '') or self.sprint.name
            return f'About sprint {label}'[:200]
        return ''

    def stamp(self, conversation: 'Conversation') -> None:
        """Record the scope on a freshly created thread.

        Also hides it from the conversations list. These threads have
        their own surface — the sprint page, the task page — and a
        project with a dozen sprints would otherwise bury the
        apprentice's real DMs under a dozen near-identical EM threads.
        Hiding does not affect reaching it: the read path authorises on
        participation, exactly as it does for the learning threads that
        set this for the same reason.
        """
        if not self.is_scoped:
            return
        conversation.sprint = self.sprint
        conversation.task = self.task
        conversation.hidden = True
        conversation.save(
            update_fields=['sprint', 'task', 'hidden', 'updated_at'],
        )
