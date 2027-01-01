"""`QueueReview` — where the reviewer reads on the codebase worker (`CODE_REVIEW_RUNS_IN`), the AI code review of the
ticket's pull request is queued there as the ticket enters Review, however it got there (`ReviewEntry`)."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.on_review.review_entry import ReviewEntry
from apps.sprints.models.enums.flow_action_kind import FlowActionKind

__all__ = ['QueueReview']


class QueueReview(BaseAction):
    kind = FlowActionKind.AGENT
    summary = 'Queue the AI code review of the pull request.'
    built = True

    def applies(self, step: FlowStep) -> bool:
        from apps.github.services.code_review.runners import ReviewRunners

        return not ReviewRunners.in_chat(step.task)

    def run(self, step: FlowStep) -> ActionResult:
        from apps.github.services.code_review import ReviewDispatch

        if (ended := ReviewEntry.without_review(step)) is not None:
            return ended
        ReviewDispatch.review(step.task)
        return ActionResult()
