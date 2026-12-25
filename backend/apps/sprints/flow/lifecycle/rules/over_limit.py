"""`OverLimit` — the moves a stage takes however full it is: urgent work, work sent back, and with `force` work GitHub
has merged already."""

from __future__ import annotations

from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models import Task


class OverLimit:
    @staticmethod
    def allowed(task: Task, source: str, target: str, *, force: bool = False) -> bool:
        from apps.github.services.code_review import MergedPrDone

        return task.expedite or FlowStages.is_back(source, target) or (force and MergedPrDone.applies(task))
