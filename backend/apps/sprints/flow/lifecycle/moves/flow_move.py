"""`FlowMove` — a move a person or the work itself asks of a Flow ticket: who asks, and how."""

from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.models import Task
from apps.sprints.services.actor import ActorContext


@dataclass
class FlowMove:
    task: Task
    #: None when nobody moves it: a rule asked only whether the ticket is ready.
    actor: ActorContext | None = None
    #: Past the checks in front of review, Deploy and Done: the work moving on by itself, or staff.
    force: bool = False
    completion_note: str = ''
    #: GitHub has merged the work already: Done is only catching up.
    closing_merged: bool = False
    #: The ticket closes as part of merging its pull request, from the app.
    merging: bool = False
    #: Set by Done's checks when the ticket closes with a pull request still to merge.
    merge_warning: str | None = None
