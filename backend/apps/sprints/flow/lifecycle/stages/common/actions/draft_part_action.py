"""`DraftPartAction` — an action about one part Flow drafts on a ticket (its `BaseDraft`): skipped once that part is
approved. Drafting it and asking for its approval both build on this."""

from __future__ import annotations

from typing import ClassVar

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
