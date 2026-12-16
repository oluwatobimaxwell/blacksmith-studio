"""`TicketThread` — the message a ticket being written grows into.

An `InPlaceMessage` whose run is collected rather than streamed, so
there is no per-step trace to show. The one phase the writer announces
before its answer is the whole progress, and it is enough — a reader
wants to know it has not stalled, not which file it is in.
"""

from __future__ import annotations

from typing import ClassVar

from apps.ai.framework.prompt_sections import user_first_name
from apps.sprints.models import Task

from apps.ai.services.in_place_message import InPlaceMessage

__all__ = ['TicketThread']

#: `writing` is announced only once the answer is already back, so a
#: line for it would be saved and fanned out to be overwritten a
#: moment later by the ticket itself.
PHASES = {'reading': 'reading the codebase'}


class TicketThread(InPlaceMessage):
    opening: ClassVar[str] = 'Writing that ticket…'
    unavailable: ClassVar[str] = (
        "I couldn't write that ticket just now — the repository may not "
        'be reachable, or somebody else has it. Ask me again in a little '
        'while, or tell me the shape and I will write it from here.'
    )

    def phase(self, name: str) -> None:
        line = PHASES.get(name)
        if line:
            self.say(line, force=True)

    def close_with(self, task: Task | None) -> bool:
        """The ticket landed. Say so, by code and title, and return
        whether one did."""
        if task is None:
            return self.close(None)
        owner = task.assignee_user
        who = f' for {user_first_name(owner)}' if owner else ''
        return self.close(f'Added **{task.code} · {task.title}** to the board{who}.')
