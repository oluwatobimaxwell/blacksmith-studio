from __future__ import annotations

from apps.sprints.models import FlowWaitReason, Task, TaskStatus, TestLeft
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_stage_count import FlowStageCount
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.flow.services.flow_ticket_standing import FlowTicketStanding
from apps.sprints.flow.services.flow_wait import FlowWait


class FlowTicketReading:
    """Reads where each ticket on a Flow board stands, against the board's columns as they are now.

    Waiting for room: Plan or Specs, or Test passed, while the next stage is full and nothing else keeps it out.
    Waiting on its owner: test cases to run once the review and CI passed, then in Deploy its approval; in any stage,
    a ticket an agent handed back.
    """

    def __init__(self, stages: dict[str, FlowStageCount]) -> None:
        # Lazy: the stage routes load the task services, which load Flow's.
        from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute

        self._stages = stages
        self._route = FlowStageRoute()

    def read(self, task: Task, *, since) -> FlowTicketStanding:
        """`since`: when the ticket entered the stage it is in."""
        if task.blocked_by_agent_slug:
            return FlowTicketStanding(wait=self._wait(task, FlowWaitReason.NEEDS_YOU, task.blocked_at))
        if task.status == TaskStatus.REVIEW:
            return FlowTicketStanding(
                waiting_for_room=self._route.past_review(task) is not None and self._held_for_room(task)
            )
        if task.status == TaskStatus.TEST:
            left = self._route.test_left(task)
            if left == TestLeft.TEST_CASES:
                return FlowTicketStanding(wait=self._wait(task, FlowWaitReason.QA, since))
            return FlowTicketStanding(waiting_for_room=left == TestLeft.PASSED and self._held_for_room(task))
        if task.status == TaskStatus.DEPLOY:
            return FlowTicketStanding(wait=self._wait(task, FlowWaitReason.ACCEPT, since))
        if task.status in (TaskStatus.PLAN, TaskStatus.SPECS):
            return FlowTicketStanding(waiting_for_room=self._held_for_room(task))
        return FlowTicketStanding()

    def _held_for_room(self, task: Task) -> bool:
        """The next stage is full, and that is all that keeps the ticket out (`FlowEntry.held_only_by_room`)."""
        stage = FlowStages.next_of(task.status)
        column = self._stages.get(stage)
        return column is not None and column.full and FlowEntry.held_only_by_room(task, stage)

    @staticmethod
    def _wait(task: Task, reason: str, since) -> FlowWait | None:
        if task.assignee_user_id is None:
            return None
        return FlowWait(task_id=str(task.pk), user_id=task.assignee_user_id, reason=reason, since=since)
