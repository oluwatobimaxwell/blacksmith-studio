"""`BaseDraft` — one thing Flow's planning agent drafts on a ticket and a person approves: where its text is kept, who
approved it and when, the stage it is drafted in and the stage approving it leads to, and the brief the agent works
from. One class per part, registered with `DraftRegistry`."""

from __future__ import annotations

from typing import ClassVar

from django.utils import timezone

from apps.sprints.models import FlowDraftPart, Task


class BaseDraft:
    #: A `FlowDraftPart`.
    part: ClassVar[str]
    #: The stage it is drafted in, and where approving it moves the ticket.
    stage: ClassVar[str]
    next_stage: ClassVar[str]
    #: The notice its owner gets once it is drafted.
    ready_event: ClassVar[str]
    approved_at_field: ClassVar[str]
    approved_by_field: ClassVar[str]

    @property
    def label(self) -> str:
        """The part as a person reads it in a sentence: "intent", "spec"."""
        return FlowDraftPart(self.part).label.lower()

    def text(self, task: Task) -> str:
        raise NotImplementedError

    def save_text(self, task: Task, text: str, *, actor) -> None:
        raise NotImplementedError

    def brief(self, task: Task) -> str:
        """What the planning agent is asked, as the owner's message in the ticket's chat."""
        raise NotImplementedError

    def is_approved(self, task: Task) -> bool:
        return getattr(task, self.approved_at_field) is not None

    def write(self, task: Task, text: str, *, actor) -> None:
        """The text written, its approval taken back: a draft changed after it was approved is approved again."""
        self.save_text(task, text, actor=actor)
        if self.is_approved(task):
            self._set_approval(task, None, None)

    def approve(self, task: Task, user) -> None:
        self._set_approval(task, timezone.now(), user)

    def _set_approval(self, task: Task, at, by) -> None:
        setattr(task, self.approved_at_field, at)
        setattr(task, self.approved_by_field, by)
        task.save(update_fields=[self.approved_at_field, self.approved_by_field, 'updated_at'])
