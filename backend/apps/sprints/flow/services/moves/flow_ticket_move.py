"""`FlowTicketMove` — one move of a Flow ticket from a stage to the next: who made it, when, and the stage actions it
set off."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime

from apps.sprints.models import FlowActionRun, Task


@dataclass
class FlowTicketMove:
    id: str
    task: Task
    from_status: str
    to_status: str
    at: datetime
    #: The person or agent that moved it; '' when Flow did, as after an approval.
    by_name: str
    runs: list[FlowActionRun] = field(default_factory=list)
    #: On the move into the ticket's stage now, why its agent stopped while its part may be picked up again
    #: (`StageRestart.why_stopped`); '' otherwise.
    stopped: str = ''
