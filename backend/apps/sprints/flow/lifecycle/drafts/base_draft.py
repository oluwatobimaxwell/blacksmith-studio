"""`BaseDraft` — one thing Flow's planning agent drafts on a ticket and a person approves: where its text is kept, who
approved it and when, the stage it is drafted in and the stage approving it leads to, and the brief the agent works
from. One class per part, registered with `DraftRegistry`."""

from __future__ import annotations

from typing import ClassVar

from django.utils import timezone

from apps.sprints.models import FlowDraftPart, FlowSettings, Task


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

    #: What the reviewer of an automatic stage checks the part against.
    review_points: ClassVar[str]

    def brief(self, task: Task) -> str:
        """What the planning agent is asked, as the owner's message in the ticket's chat."""
        raise NotImplementedError

    def approver(self, task: Task) -> str:
        """Who approves the part, as the planning agent is told: a reviewer agent on an automatic stage, else the owner."""
        from apps.sprints.flow.services.flow_settings_service import FlowSettingsService

        return 'A reviewer agent' if FlowSettingsService.is_automatic(task.sprint.project, self.stage) else 'The owner'

    def review_brief(self, task: Task, *, rounds: int, most: int) -> str:
        """What the reviewer of an automatic stage is asked: approve the part, ask for changes, or hand it back."""
        return (
            f'Review the {self.label} of the ticket {task.code}: {task.title}. Nobody is watching this stage, so you '
            f'approve it in place of the owner.\n\n'
            f'Read the ticket with `read_task` ({task.pk}). {self.review_points}\n\n'
            f'Then do one of these and stop:\n'
            f'- It is good enough to build from: approve it with `approve_ticket_draft`, part "{self.part}".\n'
            f'- Something the planner can fix is missing or wrong: say exactly what with `ask_for_draft_changes`. '
            f'The planner rewrites it and you are asked again. You have asked {rounds} of {most} times.\n'
            '- Only a person can settle it (a choice about the product, missing access, a question to the people who '
            'asked for it): hand the ticket to its owner with `hand_ticket_back`, saying what they need to decide.\n\n'
            f'Do not change the {self.label} or any code yourself.'
        )

    def redraft_brief(self, task: Task, note: str) -> str:
        """What the planning agent is asked once the reviewer wants changes."""
        return f'{self.brief(task)}\n\nThe reviewer asked for these changes to the {self.label}:\n\n{note}'

    def moves_on(self, settings: FlowSettings) -> bool:
        """Whether approving it moves the ticket on by itself: the project's "move on when approved", or its stage
        run with no one there."""
        return settings.advance_on_approval or settings.is_automatic(self.stage)

    def move_on(self, actor, task: Task) -> None:
        """The ticket moved to `next_stage`, as approving the part asks. Raises `NoRoom` when it has none: the ticket
        waits in its queue, marked as the approval's move."""
        # Lazy: the task services load Flow's.
        from apps.sprints.flow.services.no_room import NoRoom
        from apps.sprints.flow.services.stage_queue import StageQueue
        from apps.sprints.services.tasks.task_service import TaskService

        try:
            TaskService().set_task_status(actor=actor, task=task, status=self.next_stage, holds=True)
        except NoRoom:
            StageQueue.asked_by_approval(task, self.part)
            raise

    def approved_at(self, task: Task):
        return getattr(task, self.approved_at_field)

    def approved_by(self, task: Task):
        return getattr(task, self.approved_by_field)

    def is_approved(self, task: Task) -> bool:
        return self.approved_at(task) is not None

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
