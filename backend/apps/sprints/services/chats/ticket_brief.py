"""`TicketBrief` — a ticket as the message that hands it to a chat to work."""

from __future__ import annotations

from apps.sprints.models import Task

__all__ = ['TicketBrief']


class TicketBrief:
    #: The line that closes the ticket in its brief; what the person added follows it. The chat reads a brief back by
    #: this and its first line (`taskBriefInMessage`), so neither changes on one side alone.
    CLOSING = 'Run the tests for what you change, then open a pull request.'

    @classmethod
    def of(cls, task: Task, note: str = '') -> str:
        """Which ticket, by name and by id for the tools that read it, what it asks, to open a pull request when it is
        done, and then what the person added."""
        parts = [f'Work on {task.code}: {task.title}\nTicket {task.pk} on sprint {task.sprint_id}']
        if task.description.strip():
            parts.append(task.description.strip())
        parts.append(cls.CLOSING)
        if note.strip():
            parts.append(note.strip())
        return '\n\n'.join(parts)
