"""What the sprint already holds.

The planner is told to read the repository so it does not plan what is
already built. Nothing told it what was already *planned*: a second
run on a sprint with five tickets wrote the same five again, and the
sprint had ten. The tickets that exist are as much a fact about the
sprint as the code is, and they arrive the same way — as text the app
rendered, because this package owns no models.

Empty on a fresh sprint, and then the block says nothing at all rather
than announcing an empty list.
"""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ExistingTicket', 'ExistingBlock']


@dataclass(frozen=True, slots=True)
class ExistingTicket:
    code: str
    title: str
    status: str
    #: Who holds it, by name — this is prose, not an assignment.
    assignee: str = ''

    def render(self) -> str:
        who = f' ({self.assignee})' if self.assignee else ''
        return f'- {self.code} [{self.status}] {self.title}{who}'


class ExistingBlock:
    def __init__(self, tickets: tuple[ExistingTicket, ...] = ()) -> None:
        self._tickets = tickets

    def render(self) -> str:
        if not self._tickets:
            return ''
        return '\n'.join([
            'ALREADY ON THIS SPRINT',
            '',
            *(ticket.render() for ticket in self._tickets),
            '',
            'These exist. Do not write them again under another title, '
            'and do not write a ticket whose acceptance criteria one of '
            'these already covers. Plan what is missing: the work that '
            'has to happen for the brief to be met that nothing above '
            'is doing. If nothing is missing, return the fewest tickets '
            'the schema allows and say so in the first one\'s context.',
        ])
