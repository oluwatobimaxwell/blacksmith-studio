"""`StageAgentBrief` — what a stage's agent on an automatic stage is asked (`StageAgentAction`): its ticket, which round
this is, and on the last one, a hand-back in place of sending the ticket to Build again."""

from __future__ import annotations

from apps.sprints.models import Task

__all__ = ['StageAgentBrief']


class StageAgentBrief:
    def __init__(self, task: Task, *, round_: int, most: int) -> None:
        self._task = task
        self._round = round_
        self._most = most

    def text(self) -> str:
        raise NotImplementedError

    def _ending(self, *, when: str, first: str, back: str, last: str, after: str) -> str:
        """The choices once the agent's part is done, each a line: `back` sends the ticket to Build, or on the last
        round, `last` says what the hand-back says instead."""
        sent_back = (
            f'{last}: this is the last round, so hand the ticket to its owner with `hand_ticket_back`, saying what '
            'still stands in the way.'
            if self._round >= self._most
            else back
        )
        opening = f'This is round {self._round} of {self._most}. {when}, do one of these and stop:'
        return '\n'.join([opening, *(f'- {line}' for line in (first, sent_back, after))])
