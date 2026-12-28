"""`SpecDraft` — the ticket's spec, kept as its description: what to build and what is true when it is done, from the
approved intent. Drafted in Specs; approving it moves the ticket to Build."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.sprints.flow.lifecycle.drafts.base_draft import BaseDraft
from apps.sprints.flow.lifecycle.drafts.draft_registry import DraftRegistry
from apps.sprints.models import FlowDraftPart, Task, TaskStatus


@DraftRegistry.register
class SpecDraft(BaseDraft):
    part = FlowDraftPart.SPEC
    stage = TaskStatus.SPECS
    next_stage = TaskStatus.BUILD
    ready_event = NotificationEvent.FLOW_SPEC_READY
    approved_at_field = 'spec_approved_at'
    approved_by_field = 'spec_approved_by'
    review_points = (
        'Read the parts of the code the spec says it changes. Check that it follows the approved intent, names the '
        'code it changes correctly, and that each requirement is one a person can test.'
    )

    def text(self, task: Task) -> str:
        return task.description

    def save_text(self, task: Task, text: str, *, actor) -> None:
        from apps.sprints.services.tasks.task_service import TaskService

        TaskService().update_task(actor=actor, task=task, description=text)
        task.refresh_from_db(fields=['description'])

    def brief(self, task: Task) -> str:
        return (
            f'Write the spec for the ticket {task.code}: {task.title}, from its approved intent:\n\n'
            f'{task.intent}\n\n'
            'Read the code the change touches. Then write the spec: what to build, the parts of the code it changes, and '
            'the requirements that are true when it is done, each one something a person can test. Do not change any '
            'code.\n\n'
            f'Save it with the `write_ticket_draft` tool, part "spec", on ticket {task.pk}. It replaces the ticket\'s '
            f'description, and {self.approver(task).lower()} approves it before the teammate builds it.'
        )
