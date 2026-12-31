"""`OverLimit` — the moves a stage takes however full it is: urgent work, and work Flow itself sends back, as a review
asks for changes, a test case fails, a push lands after the review, or an accepted ticket is reopened. A person
dragging a card back waits for room like any other move."""

from __future__ import annotations

from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models import Task


class OverLimit:
    @staticmethod
    def allowed(task: Task, source: str, target: str, *, force: bool = False) -> bool:
        """`force`: the work moving by itself (`TaskStageRouter`), or a forced move such as reopening."""
        return task.expedite or (force and FlowStages.is_back(source, target))
