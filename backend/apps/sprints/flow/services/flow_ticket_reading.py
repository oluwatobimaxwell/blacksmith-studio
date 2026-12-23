from __future__ import annotations

from apps.sprints.models import FlowWaitReason, Task, TaskStatus, TestLeft
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_stage_count import FlowStageCount
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.flow.services.flow_ticket_standing import FlowTicketStanding
from apps.sprints.flow.services.flow_wait import FlowWait


class FlowTicketReading:
    """Reads where each ticket on a Flow board stands, against the board's columns as they are now.

    Waiting for room: Plan or Design with what the next stage needs, or Test passed, while the next stage is full.
    Waiting on its owner: test cases to run once the review and CI passed, then in Deploy the design review, then
    acceptance.
    """

    def __init__(self, stages: dict[str, FlowStageCount]) -> None:
        # Lazy: the stage routes load the task services, which load Flow's.
        from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute

        self._stages = stages
        self._route = FlowStageRoute()

    def read(self, task: Task, *, since) -> FlowTicketStanding:
        """`since`: when the ticket entered the stage it is in."""
        if task.status == TaskStatus.TEST:
            left = self._route.test_left(task)
            if left == TestLeft.TEST_CASES:
                return FlowTicketStanding(wait=self._wait(task, FlowWaitReason.QA, since))
            return FlowTicketStanding(waiting_for_room=left == TestLeft.PASSED and self._next_full(task))
        if task.status == TaskStatus.DEPLOY:
            reason = FlowWaitReason.DESIGN_REVIEW if self._route.design_left(task) else FlowWaitReason.ACCEPT
            return FlowTicketStanding(wait=self._wait(task, reason, since))
        if task.status in (TaskStatus.PLAN, TaskStatus.DESIGN) and self._next_full(task):
            return FlowTicketStanding(waiting_for_room=FlowEntry.ready(task, FlowStages.next_of(task.status)))
        return FlowTicketStanding()

    def _next_full(self, task: Task) -> bool:
        column = self._stages.get(FlowStages.next_of(task.status))
        return column is not None and column.full

    @staticmethod
    def _wait(task: Task, reason: str, since) -> FlowWait | None:
        if task.assignee_user_id is None:
            return None
        return FlowWait(task_id=str(task.pk), user_id=task.assignee_user_id, reason=reason, since=since)
