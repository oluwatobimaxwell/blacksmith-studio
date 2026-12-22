"""On Flow: where new and restored tickets start, and code written only from Build on, however a run starts."""

from __future__ import annotations

from apps.ai.agent_slugs import AgentSlug
from apps.sprints.models import ProjectSession, SessionTicket, TaskStatus
from apps.sprints.services.__tests__._flow_case import FlowCase
from apps.sprints.services.chats.session_tickets import SessionTickets
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.flow.stage_full import StageFull
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.tasks.task_service import TaskDraftSpec, TaskService
from apps.sprints.utils.enums import ProjectSessionKind


class FlowWorkTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        type(self.project).objects.filter(pk=self.project.pk).update(ai_teammates_enabled=True)
        self.project.refresh_from_db()
        self.session = ProjectSession.objects.create(
            project=self.project,
            user=self.owner,
            kind=ProjectSessionKind.CODE,
            agent_slug=AgentSlug.RAVI,
        )

    def test_should_refuse_a_code_run_before_build(self) -> None:
        for status in (TaskStatus.BACKLOG, TaskStatus.PLAN, TaskStatus.DESIGN, TaskStatus.MAINTAIN):
            ticket = self.ticket(status, assignee_agent_slug=AgentSlug.RAVI)
            with self.subTest(status=status), self.assertRaisesMessage(TaskMutationError, 'before any code is written'):
                TaskRunService.require_workable(ticket)

    def test_should_pull_a_ticket_with_an_approved_spec_into_build_when_a_chat_takes_it(self) -> None:
        ticket = self.ticket()

        SessionTickets().record(session=self.session, task=ticket, user=self.owner)

        ticket.refresh_from_db()
        self.assertEqual(ticket.status, TaskStatus.BUILD)

    def test_should_refuse_a_chat_the_ticket_while_build_is_full(self) -> None:
        self.fill(TaskStatus.BUILD, 2)
        ticket = self.ticket()

        with self.assertRaises(StageFull):
            SessionTickets().record(session=self.session, task=ticket, user=self.owner)

        self.assertFalse(SessionTicket.objects.filter(task=ticket).exists())

    def test_should_refuse_a_chat_a_ticket_still_in_plan(self) -> None:
        with self.assertRaisesMessage(TaskMutationError, 'This ticket is in Plan'):
            SessionTickets().record(session=self.session, task=self.ticket(TaskStatus.PLAN), user=self.owner)

    def test_should_start_new_tickets_in_the_backlog(self) -> None:
        tasks = TaskService()
        one = tasks.create_task(actor=self.actor, sprint=self.board, title='One')
        [batch] = tasks.bulk_create_tasks(actor=self.actor, sprint=self.board, specs=[TaskDraftSpec(title='Two')])

        self.assertEqual((one.status, batch.status), (TaskStatus.BACKLOG, TaskStatus.BACKLOG))

    def test_should_restore_a_cancelled_ticket_to_the_backlog(self) -> None:
        restored = TaskService().restore_task(actor=self.actor, task=self.ticket(TaskStatus.CANCELLED))

        self.assertEqual(restored.status, TaskStatus.BACKLOG)
