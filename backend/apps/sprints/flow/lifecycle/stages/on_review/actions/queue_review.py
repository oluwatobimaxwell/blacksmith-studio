"""`QueueReview` — the AI code review of the ticket's pull request is queued as the ticket enters Review, however it
got there. Tickets sharing a pull request get one review of its head (`ReviewOnce`). When none is sent (the plan has
no code review, or the head was reviewed already), the ticket moves on at once where its review and CI stand, as a
review's verdict would have moved it."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.review_once import ReviewOnce
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class QueueReview(BaseAction):
    kind = FlowActionKind.AGENT
    summary = 'Queue the AI code review of the pull request.'
    built = True

    def run(self, step: FlowStep) -> ActionResult:
        from apps.github.services.code_review import ReviewDispatch, ReviewPlan
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        task = step.task
        if not ReviewPlan.allows(task):
            TaskStageRouter().settle(task)
            return ActionResult(message="The project's plan has no code review.")
        pr = task.linked_pull_request()
        if pr is None:
            raise ActionRefused('No pull request is linked to this ticket, so there is nothing to review.')
        if not ReviewOnce.claim(pr):
            TaskStageRouter().settle(task)
            return ActionResult(message='Its pull request was already sent for review at this commit.')
        ReviewDispatch.review(task)
        return ActionResult()
