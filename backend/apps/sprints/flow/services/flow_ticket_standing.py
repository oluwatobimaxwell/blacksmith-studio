from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.flow.services.flow_wait import FlowWait


@dataclass(frozen=True)
class FlowTicketStanding:
    """Where one ticket stands on its board: done with its stage while the next is full, and who it waits on."""

    waiting_for_room: bool = False
    wait: FlowWait | None = None
