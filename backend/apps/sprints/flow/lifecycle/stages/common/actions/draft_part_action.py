"""`DraftPartAction` — an action about one part Flow drafts on a ticket (its `BaseDraft`): skipped once that part is
approved. Drafting it and asking for its approval both build on this."""

from __future__ import annotations

from typing import ClassVar

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.drafts import BaseDraft, DraftRegistry
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep


class DraftPartAction(BaseAction):
    built = True
    #: A `FlowDraftPart`.
    part: ClassVar[str]

    @property
    def draft(self) -> BaseDraft:
        return DraftRegistry.of(self.part)

    def applies(self, step: FlowStep) -> bool:
        return not self.draft.is_approved(step.task)

    def ticket_changed(self, step: FlowStep) -> ActionResult | None:
        """The part was written, or approved: the action's work is ready to settle without waiting for the turn to
        end."""
        step.task.refresh_from_db()
        if self.draft.is_approved(step.task):
            return ActionResult(message=f'The {self.draft.label} is approved.')
        if not self.draft.text(step.task).strip():
            return None
        return ActionResult(message=self.written(step))

    def written(self, step: FlowStep) -> str:
        """What the action does once its part is written, and a sentence for the person."""
        raise NotImplementedError
