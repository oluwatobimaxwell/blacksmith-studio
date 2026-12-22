"""On Flow: where new and restored tickets start, and code written only from Build on, however a run starts."""

from __future__ import annotations

from unittest import mock

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.ai.agent_slugs import AgentSlug
from apps.sprints.models import (
    ProjectSession,
    SessionTicket,
    SprintEvent,
    Task,
    TaskMessage,
    TaskRun,
    TaskRunState,
    TaskStatus,
)
from apps.sprints.services.__tests__._flow_case import FlowCase
from apps.sprints.services.chats.session_tickets import SessionTickets
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.chats.task_to_chat import TaskToChat
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.flow.stage_full import StageFull
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.tasks.task_service import TaskDraftSpec, TaskService
from apps.sprints.utils.enums import ProjectSessionKind, TaskRunKind


class FlowWorkTests(StandInTeam, FlowCase):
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

    def test_should_refuse_code_on_a_draft_by_a_run_or_a_chat(self) -> None:
        draft = self.ticket(TaskStatus.DRAFT, assignee_agent_slug=AgentSlug.RAVI)

        with self.assertRaisesMessage(TaskMutationError, 'Code is written once it is in Build'):
            TaskRunService.require_workable(draft)
        with self.assertRaisesMessage(TaskMutationError, 'Code is written once it is in Build'):
            SessionTickets().record(session=self.session, task=draft, user=self.owner)
        self.assertFalse(SessionTicket.objects.filter(task=draft).exists())

    def test_should_cancel_a_queued_run_whose_ticket_went_back_before_build(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD, assignee_agent_slug=AgentSlug.RAVI)
        runs = TaskRunService()
        run = runs.queue(ticket, TaskRunKind.TURN, agent_slug=AgentSlug.RAVI)
        Task.objects.filter(pk=ticket.pk).update(status=TaskStatus.PLAN)
        run.refresh_from_db()

        refusal = runs.refusal_to_run(run)

        run.refresh_from_db()
        self.assertEqual((refusal, run.state), ('the ticket left Build', TaskRunState.CANCELLED))

    def handed_over(self, ticket):
        """`ticket` handed to a new code chat, which has a turn queued to read its brief."""
        with mock.patch.object(TaskRunService, 'dispatch'), mock.patch.object(TaskMessageService, 'require_credit'):
            session = TaskToChat().hand_over(user=self.owner, task=ticket, kind=ProjectSessionKind.CODE)
        return session, TaskRun.objects.get(session=session)

    def test_should_hold_back_a_cancelled_or_redrafted_tickets_brief_and_cancel_the_turn_waiting_for_it(self) -> None:
        for status in (TaskStatus.CANCELLED, TaskStatus.DRAFT):
            ticket = self.ticket(assignee_agent_slug=AgentSlug.RAVI)
            _, run = self.handed_over(ticket)
            Task.objects.filter(pk=ticket.pk).update(status=status)

            with self.subTest(status=status):
                self.assertEqual(list(TaskMessageService.waiting_for(run)), [])
                self.assertEqual(TaskRunService().refusal_to_run(run), 'the ticket left Build')
                run.refresh_from_db()
                self.assertEqual(run.state, TaskRunState.CANCELLED)
                self.assertIn(ticket.code, run.message)

    def test_should_still_deliver_the_chats_other_work_while_a_brief_is_held_back(self) -> None:
        held_back = (
            TaskStatus.BACKLOG,
            TaskStatus.PLAN,
            TaskStatus.DESIGN,
            TaskStatus.MAINTAIN,
            TaskStatus.CANCELLED,
            TaskStatus.DRAFT,
        )
        for status in held_back:
            ticket = self.ticket(assignee_agent_slug=AgentSlug.RAVI)
            session, run = self.handed_over(ticket)
            other = self.ticket(assignee_agent_slug=AgentSlug.RAVI)
            with mock.patch.object(TaskMessageService, 'require_credit'):
                SessionTickets().hand_in(session=session, user=self.owner, task=other)
            Task.objects.filter(pk=ticket.pk).update(status=status)
            asked = TaskMessage.objects.create(session=session, author=self.owner, body='What does the header do?')

            with self.subTest(status=status):
                waiting = list(TaskMessageService.waiting_for(run))
                self.assertEqual([each.ticket_id for each in waiting], [other.pk, None])
                self.assertEqual(waiting[1], asked)
                self.assertEqual(TaskRunService().refusal_to_run(run), '')
            Task.objects.filter(pk=other.pk).update(status=TaskStatus.DONE)

    def test_should_never_deliver_the_brief_of_a_ticket_deleted_before_its_turn_starts(self) -> None:
        ticket = self.ticket(assignee_agent_slug=AgentSlug.RAVI)
        _, run = self.handed_over(ticket)
        TaskService().delete_task(actor=self.actor, task=ticket)

        self.assertEqual(list(TaskMessageService.waiting_for(run)), [])
        self.assertEqual(TaskRunService().refusal_to_run(run), 'the ticket left Build')
        run.refresh_from_db()
        self.assertEqual(
            (run.state, run.message), (TaskRunState.CANCELLED, 'The ticket this chat was handed was deleted.')
        )

    def test_should_not_queue_a_turn_for_a_held_brief_once_the_chats_other_messages_are_answered(self) -> None:
        ticket = self.ticket(assignee_agent_slug=AgentSlug.RAVI)
        session, run = self.handed_over(ticket)
        TaskService().delete_task(actor=self.actor, task=ticket)
        asked = TaskMessage.objects.create(session=session, author=self.owner, body='What does the header do?')
        runs = TaskRunService()
        TaskMessageService().deliver(str(asked.pk), run)
        TaskRun.objects.filter(pk=run.pk).update(state=TaskRunState.SUCCEEDED)
        run.refresh_from_db()

        with mock.patch.object(TaskRunService, 'dispatch'):
            runs._answer_waiting_messages(run)
            self.assertEqual(TaskRun.objects.filter(session=session).count(), 1)

            TaskMessage.objects.create(session=session, author=self.owner, body='And the footer?')
            runs._answer_waiting_messages(run)
        self.assertEqual(TaskRun.objects.filter(session=session, state=TaskRunState.QUEUED).count(), 1)

    def test_should_keep_a_tickets_own_chat_from_its_running_session_once_it_went_back_before_build(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD, assignee_agent_slug=AgentSlug.RAVI)
        run = TaskRunService().queue(ticket, TaskRunKind.TURN, agent_slug=AgentSlug.RAVI)
        TaskRun.objects.filter(pk=run.pk).update(state=TaskRunState.RUNNING)
        sent = TaskMessage.objects.create(task=ticket, author=self.owner, body='Also the footer.')
        Task.objects.filter(pk=ticket.pk).update(status=TaskStatus.PLAN)
        ticket.refresh_from_db()

        with mock.patch.object(TaskMessageService, 'require_credit'):
            with self.assertRaisesMessage(TaskMutationError, 'This ticket is in Plan'):
                TaskMessageService().post(actor=self.actor, task=ticket, body='And the sidebar.')
        self.assertNotIn(sent, TaskMessageService.waiting_for(run))
        self.assertEqual(TaskMessage.objects.filter(task=ticket).count(), 1)

    def test_should_cancel_a_chats_queued_turn_once_its_ticket_went_back_before_build(self) -> None:
        ticket = self.ticket(assignee_agent_slug=AgentSlug.RAVI)
        _, run = self.handed_over(ticket)
        Task.objects.filter(pk=ticket.pk).update(status=TaskStatus.PLAN)

        refusal = TaskRunService().refusal_to_run(run)

        run.refresh_from_db()
        self.assertEqual((refusal, run.state), ('the ticket left Build', TaskRunState.CANCELLED))
        self.assertIn(ticket.code, run.message)

    def test_should_leave_the_ticket_and_chats_untouched_when_build_refuses_the_hand_over(self) -> None:
        self.fill(TaskStatus.BUILD, 2)
        ticket = self.ticket()
        Task.objects.filter(pk=ticket.pk).update(assignee_user=None)
        ticket.refresh_from_db()
        chats = ProjectSession.objects.count()

        with self.assertRaises(StageFull):
            TaskToChat().hand_over(user=self.owner, task=ticket, kind=ProjectSessionKind.CODE)

        ticket.refresh_from_db()
        self.assertIsNone(ticket.assignee_user_id)
        self.assertEqual(ProjectSession.objects.count(), chats)
        self.assertFalse(SprintEvent.objects.filter(task=ticket).exists())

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
