"""The planning agent saves a Flow ticket's intent with `write_ticket_draft`, and is refused outside the part's stage."""

from __future__ import annotations

from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.models import TaskStatus
from studio.agent.tools.base import StudioContext, Surface
from studio.agent.tools.planning.tasks.write_ticket_draft import WriteTicketDraftTool


class WriteTicketDraftToolTests(FlowCase):
    def test_should_save_the_intent_while_the_ticket_is_in_plan(self) -> None:
        task = self.ticket(TaskStatus.PLAN, approved=False)
        ctx = StudioContext(user=self.owner, project=self.project, surface=Surface.CODE)

        saved = WriteTicketDraftTool().call(
            ctx, {'task_id': str(task.pk), 'part': 'intent', 'text': 'Members sign in.'}
        )

        self.assertFalse(saved.reason)
        task.refresh_from_db()
        self.assertEqual(task.intent, 'Members sign in.')

    def test_should_refuse_a_spec_while_the_ticket_is_in_plan(self) -> None:
        task = self.ticket(TaskStatus.PLAN, approved=False)
        ctx = StudioContext(user=self.owner, project=self.project, surface=Surface.CODE)

        refused = WriteTicketDraftTool().call(ctx, {'task_id': str(task.pk), 'part': 'spec', 'text': 'Build it.'})

        self.assertEqual(refused.reason, 'invalid_operation')
        task.refresh_from_db()
        self.assertEqual(task.description, '')
