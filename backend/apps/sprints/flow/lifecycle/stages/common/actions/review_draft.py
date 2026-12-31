"""`ReviewDraft` — on an automatic stage, the reviewer reads the part the planning agent drafted, in the ticket's chat,
in place of its owner. It decides: it approves the part, and the ticket moves on; it asks for changes, and the planning
agent rewrites the part and the reviewer reads it again, a few times at most (`FlowDraftReviews`); or it hands the
ticket back to its owner. The run waits until one of these. Each stage's review action names its part."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import DONE_STATES
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.common.actions.draft_part_action import DraftPartAction
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace
from apps.sprints.models import FlowDraftReviewState, TaskRun
from apps.sprints.models.enums.flow_action_kind import FlowActionKind
from apps.sprints.models.enums.flow_role import FlowRole


class ReviewDraft(DraftPartAction):
    kind = FlowActionKind.AGENT
    takes_turn = True
    on_automatic = True

    def agent_slug(self) -> str:
        """The reviewer's: its decision is the stage's, though it may ask the planning agent for a rewrite."""
        from apps.ai.team_duties import TeamDuties

        return TeamDuties.reviewer_slug()

    def run(self, step: FlowStep) -> ActionResult:
        return self._settled(step) or self._ask_next(step, self._review(step))

    def turn_ended(self, step: FlowStep, turn: TaskRun) -> ActionResult:
        if turn.state not in DONE_STATES:
            raise ActionRefused(turn.message or 'The agent stopped before it finished.')
        return self._after_turn(step)

    def replied(self, step: FlowStep, turn: TaskRun) -> ActionResult:
        return self._after_turn(step)

    def ticket_changed(self, step: FlowStep) -> ActionResult | None:
        """Approved or handed back: done. Rewritten as the reviewer asked: the reviewer reads it again."""
        if (settled := self._settled(step)) is not None:
            return settled
        review = self._review(step)
        return self._ask_next(step, review) if review.state == FlowDraftReviewState.REDRAFTED else None

    def _after_turn(self, step: FlowStep) -> ActionResult:
        if (settled := self._settled(step)) is not None:
            return settled
        review = self._review(step)
        if review.state in (FlowDraftReviewState.CHANGES_ASKED, FlowDraftReviewState.REDRAFTED):
            return self._ask_next(step, review)
        if review.state == FlowDraftReviewState.REDRAFTING:
            raise ActionRefused(f'The planning agent stopped without rewriting the {self.draft.label}.')
        raise ActionRefused(
            f'The reviewer stopped without approving the {self.draft.label}, asking for changes, or handing the ticket '
            'back.'
        )

    def _settled(self, step: FlowStep) -> ActionResult | None:
        step.task.refresh_from_db()
        if self.draft.is_approved(step.task):
            return ActionResult(message=f'The reviewer approved the {self.draft.label}.')
        if step.task.blocked_by_agent_slug:
            return ActionResult(message='The reviewer handed the ticket back to its owner.')
        return None

    def _review(self, step: FlowStep):
        from apps.sprints.flow.services.drafts.flow_draft_reviews import FlowDraftReviews

        return FlowDraftReviews.open(step.task, self.part, type(self).__name__)

    def _ask_next(self, step: FlowStep, review) -> ActionResult:
        """The planning agent, when the reviewer asked for changes, else the reviewer, asked in the ticket's chat."""
        from apps.ai.team_duties import TeamDuties
        from apps.sprints.flow.services.drafts.flow_draft_reviews import FlowDraftReviews

        rewrites = review.state == FlowDraftReviewState.CHANGES_ASKED
        agent = TeamDuties.planner_slug() if rewrites else TeamDuties.reviewer_slug()
        role = FlowRole.PLANNER if rewrites else FlowRole.REVIEWER
        if (waiting := TicketChats.make_room(step.task, agent, role)) is not None:
            return waiting
        if rewrites:
            FlowDraftReviews.move(review, FlowDraftReviewState.REDRAFTING)
            brief = self.draft.redraft_brief(step.task, review.note)
            asked = f"Rewrite the {self.draft.label} with the reviewer's notes."
        else:
            FlowDraftReviews.move(review, FlowDraftReviewState.REVIEWING)
            brief = self.draft.review_brief(step.task, rounds=review.rounds, most=FlowDraftReviews.MOST_ROUNDS)
            asked = self.summary
        return ActionResult(chat=TicketWorkspace().ask(step.task, agent, brief, role=role, asked=asked), waiting=True)
