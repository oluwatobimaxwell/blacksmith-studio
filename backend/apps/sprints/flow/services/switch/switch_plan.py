"""`SwitchPlan` — every change a switch between Sprints and Flow makes, read before anything changes."""

from __future__ import annotations

import hashlib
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
    #: `(ticket, needs)` codes of the dependencies the switch removes: a dependency joins tickets on one sprint, and
    #: these two end on different ones. Every other dependency is kept.
    dependencies_dropped: list[tuple[str, str]] = field(default_factory=list)
    #: Why the switch is refused, for the preview: empty when it may go ahead.
    refusal: str = ''

    @property
    def revision(self) -> str:
        """What the plan changes, as a short fingerprint: the preview hands it on and the switch confirms against it,
        so it makes only the changes the person read."""
        moves = sorted(
            (str(m.task.pk), str(m.target.pk), m.status, m.spec_approved, m.blocked_reason) for m in self.moves
        )
        sprints = [
            sorted(str(s.pk) for s in group)
            for group in (self.goals_from, self.completed, self.archived, self.restored)
        ]
        rest = [sorted(str(goal.pk) for goal in self.goals_closed), sorted(str(call) for call in self.call_ids)]
        return hashlib.sha256(repr((self.to, moves, sprints, rest, self.dependencies_dropped)).encode()).hexdigest()[
            :16
        ]

    def tickets_by_status(self) -> list[tuple[str, int]]:
        """How many tickets end in each status, in the order they first appear."""
        return list(Counter(move.status for move in self.moves).items())

    def kept_on_backlog(self) -> int:
        """To Sprints: the tickets with no sprint to go back to, which wait on the backlog."""
        return sum(1 for move in self.moves if move.target.is_backlog and self.to == DeliveryMode.SPRINT)
