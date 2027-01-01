"""`ReviewEntry` — what stands before the ticket's pull request is reviewed as it enters Review, wherever the reviewer
reads it: the plan must have code review, a pull request must be linked, and tickets sharing one get one review of its
head (`ReviewOnce`). When none is asked for, the ticket moves on at once where its review and CI stand, as a review's
verdict would have moved it."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.review_once import ReviewOnce

__all__ = ['ReviewEntry']


class ReviewEntry:
    @staticmethod
    def without_review(step: FlowStep, *, claim: bool = True) -> ActionResult | None:
        """The action's result when no review is to be asked for, or None to ask for one. `claim`: take the pull
        request's head for this ticket's review, which a run picking up where it stopped has already."""
        from apps.github.services.code_review import ReviewPlan
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        task = step.task
        if not ReviewPlan.allows(task):
            TaskStageRouter().settle(task)
            return ActionResult(message="The project's plan has no code review.")
        pr = task.linked_pull_request()
        if pr is None:
            raise ActionRefused('No pull request is linked to this ticket, so there is nothing to review.')
        if claim and not ReviewOnce.claim(pr, holder=str(task.pk)):
            TaskStageRouter().settle(task)
            return ActionResult(message='Its pull request was already sent for review at this commit.')
        return None
