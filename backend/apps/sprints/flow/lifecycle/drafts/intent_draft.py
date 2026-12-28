"""`IntentDraft` — the ticket's intent: what is wanted, why and under which limits, in a few plain sentences. Drafted
in Plan; approving it moves the ticket to Specs."""

from __future__ import annotations

from apps.notifications.enums import NotificationEvent
from apps.sprints.flow.lifecycle.drafts.base_draft import BaseDraft
from apps.sprints.flow.lifecycle.drafts.draft_registry import DraftRegistry
from apps.sprints.models import FlowDraftPart, Task, TaskStatus


@DraftRegistry.register
class IntentDraft(BaseDraft):
    part = FlowDraftPart.INTENT
    stage = TaskStatus.PLAN
    next_stage = TaskStatus.SPECS
    ready_event = NotificationEvent.FLOW_INTENT_READY
    approved_at_field = 'intent_approved_at'
    approved_by_field = 'intent_approved_by'
    review_points = (
        'Check that the intent says what is wanted, why and for whom, and the limits the work stays within, in plain '
        'words, and that it matches what the ticket asks for.'
    )

    def text(self, task: Task) -> str:
        return task.intent

    def save_text(self, task: Task, text: str, *, actor) -> None:
        task.intent = text
        task.save(update_fields=['intent', 'updated_at'])

    def brief(self, task: Task) -> str:
        return (
            f'Write the intent for the ticket {task.code}: {task.title}.\n\n'
            'Read the ticket and the parts of the code it touches. Then write, in a few plain sentences: what is wanted, '
            'why it is wanted and who it helps, and the limits the work has to stay within. Do not plan the work or '
            'change any code.\n\n'
            f'Save it with the `write_ticket_draft` tool, part "intent", on ticket {task.pk}, then stop. '
            f'{self.approver(task)} approves it, and the ticket moves to Specs, where you are asked for the spec. Until '
            'then no spec can be saved and the ticket cannot be moved, so do not try.'
        )
