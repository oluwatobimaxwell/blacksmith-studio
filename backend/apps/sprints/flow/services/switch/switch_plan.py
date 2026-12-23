"""`SwitchPlan` — every change a switch between Sprints and Flow makes, read before anything changes."""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass, field

from apps.projects.models import DeliveryMode
from apps.sprints.models import Goal, Sprint
from apps.sprints.flow.services.switch.switch_move import SwitchMove


@dataclass
class SwitchPlan:
    #: The delivery mode the project moves to.
    to: str
    moves: list[SwitchMove] = field(default_factory=list)
    #: To Flow: the sprints that become goals. To Sprints: none.
    goals_from: list[Sprint] = field(default_factory=list)
    #: To Sprints: the open goals that close. To Flow: none.
    goals_closed: list[Goal] = field(default_factory=list)
    completed: list[Sprint] = field(default_factory=list)
    archived: list[Sprint] = field(default_factory=list)
    restored: list[Sprint] = field(default_factory=list)
    #: The booked kickoff and retro calls cancelled.
    call_ids: list = field(default_factory=list)
    #: Why the switch is refused, for the preview: empty when it may go ahead.
    refusal: str = ''

    def tickets_by_status(self) -> list[tuple[str, int]]:
        """How many tickets end in each status, in the order they first appear."""
        return list(Counter(move.status for move in self.moves).items())

    def kept_on_backlog(self) -> int:
        """To Sprints: the tickets with no sprint to go back to, which wait on the backlog."""
        return sum(1 for move in self.moves if move.target.is_backlog and self.to == DeliveryMode.SPRINT)
