"""`PullApproved` — a ticket whose intent or spec was approved while it was in the stage it is drafted in, moved on
once the next stage has room, as its approval asked for (`FlowDraftApproval`) and a full stage held up. A part
approved before the ticket came back to its stage, as it was sent or dragged back, is not owed the move."""

from __future__ import annotations

from typing import TYPE_CHECKING

from django.db.models import F, QuerySet

from apps.projects.models import Project

from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.pulls.base_pull import BasePull
from apps.sprints.flow.services.stage_entry import StageEntry
from apps.sprints.models import FlowSettings, Task
from apps.sprints.services.actor import ActorContext

if TYPE_CHECKING:
    from apps.sprints.flow.lifecycle.drafts.base_draft import BaseDraft


class PullApproved(BasePull):
    def __init__(self, part: str) -> None:
        """`part`: a `FlowDraftPart`."""
        self.part = part

    @property
    def draft(self) -> BaseDraft:
        # Lazy: the drafts load the stages, which load the task services, which load these.
        from apps.sprints.flow.lifecycle.drafts import DraftRegistry

        return DraftRegistry.of(self.part)

    @property
    def source(self) -> str:
        return self.draft.stage

    @property
    def target(self) -> str:
        return self.draft.next_stage

    def queue(self, project: Project) -> QuerySet[Task]:
        """Only the tickets whose part was approved since they entered the stage, read in one query."""
        approved = {f'{self.draft.approved_at_field}__gte': F('entered_at')}
        return StageEntry.annotated(super().queue(project)).filter(**approved)

    def applies(self, settings: FlowSettings) -> bool:
        return self.draft.moves_on(settings)

    def ready(self, task: Task) -> bool:
        approved_at = self.draft.approved_at(task)
        if approved_at is None or approved_at < StageEntry.of(task):
            return False
        return FlowEntry.ready(task, self.draft.next_stage)

    def take(self, task: Task) -> None:
        """As whoever approved it, the move theirs."""
        self.draft.move_on(ActorContext(user=self.draft.approved_by(task) or task.sprint.project.user), task)
