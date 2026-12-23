"""`SwitchMove` — one open ticket as a switch between Sprints and Flow moves it."""

from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.models import Sprint, Task


@dataclass(frozen=True)
class SwitchMove:
    task: Task
    #: Where it goes: the board on a move to Flow, the sprint it came from (or the backlog) on a move back.
    target: Sprint
    status: str
    #: The sprint it was on before the switch: its goal, on a move to Flow.
    from_sprint: Sprint
    #: Its spec counts as approved by whoever switched: a planned ticket with a description, on a move to Flow.
    spec_approved: bool = False
    #: Why it is blocked, kept on the ticket: its block, as Flow holds one beside the stage.
    blocked_reason: str = ''
