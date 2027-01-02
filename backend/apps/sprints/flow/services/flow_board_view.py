from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

from apps.sprints.flow.services.flow_queued import FlowQueued
from apps.sprints.flow.services.flow_stage_count import FlowStageCount
from apps.sprints.flow.services.flow_wait import FlowWait


@dataclass(frozen=True)
class FlowBoardView:
    """What a Flow board shows besides its tickets: each column's count and limit, the tickets that finished a stage
    while the next is full, who each ticket waits on, and the tickets waiting in each stage's queue. Done shows the tickets closed since `done_since`."""

    board_id: str
    done_since: datetime
    stages: list[FlowStageCount]
    waiting_for_room: list[str]
    waiting_on: list[FlowWait]
    queued: list[FlowQueued]
