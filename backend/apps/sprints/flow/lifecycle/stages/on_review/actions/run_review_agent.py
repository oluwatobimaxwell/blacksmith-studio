"""`RunReviewAgent` — where the reviewer reads in the ticket's chat (`CODE_REVIEW_RUNS_IN`), Review's reviewer takes a
turn there as the ticket enters Review (`ReviewerBrief`), reading the change in the chat's own sandbox. Its part is done
once its review of the pull request's head is posted: the verdict moves the ticket on, or back to Build."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.common.actions.stage_agent_action import StageAgentAction
from apps.sprints.flow.lifecycle.stages.on_review.review_entry import ReviewEntry
from apps.sprints.flow.lifecycle.stages.on_review.reviewer_brief import ReviewerBrief
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_role import FlowRole

__all__ = ['RunReviewAgent']


class RunReviewAgent(StageAgentAction):
    summary = 'Review the pull request in the ticket’s chat.'
    stage = TaskStatus.REVIEW
    who = FlowRole.REVIEWER

    def applies(self, step: FlowStep) -> bool:
        from apps.github.services.code_review.runners import ReviewRunners

        return ReviewRunners.in_chat(step.task)

    def run(self, step: FlowStep) -> ActionResult:
        if (ended := ReviewEntry.without_review(step, claim=not step.resumes)) is not None:
            return ended
        return super().run(step)

    def agent_slug(self) -> str:
        from apps.ai.team_duties import TeamDuties

        return TeamDuties.reviewer_slug()

    def brief(self, step: FlowStep, *, round_: int) -> str:
        return ReviewerBrief(step.task, round_=round_, most=self.MOST_ROUNDS).text()

    def done(self, step: FlowStep) -> str | None:
        from apps.github.models import ReviewResult

        task = step.task
        latest, pr = task.latest_review_round(), task.linked_pull_request()
        if latest is None or pr is None or latest.commit_sha != pr.head_sha:
            return None
        if latest.result == ReviewResult.APPROVED:
            return 'The reviewer approved the pull request.'
        if latest.result == ReviewResult.CHANGES_REQUESTED:
            return 'The reviewer asked for changes.'
        return None

    def unfinished(self, step: FlowStep) -> str:
        return 'The reviewer stopped before posting its review.'
