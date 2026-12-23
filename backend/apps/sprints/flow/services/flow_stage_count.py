from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.flow.services.flow_limit import FlowLimit


@dataclass(frozen=True)
class FlowStageCount:
    """One column of a Flow board: how many tickets it holds, against its limit when it has one."""

    stage: str
    count: int
    limit: FlowLimit | None = None

    @property
    def full(self) -> bool:
        return self.limit is not None and self.count >= self.limit.limit
