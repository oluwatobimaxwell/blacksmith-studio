"""Plan's and Specs' real actions: entering a stage has the planning agent draft its part in the ticket's chat, the
owner is asked to approve it once it is written, and approving moves the ticket on when the project says so."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache
from rest_framework.exceptions import PermissionDenied

from apps.ai.team_duties import TeamDuties
from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace
from apps.sprints.flow.services.drafts import FlowDraftApproval, FlowDraftReading, FlowDraftWriter
from apps.sprints.flow.services.flow_settings_service import FlowSettingsService
from apps.sprints.models import (
    FlowActionRunStatus,
    FlowDraftPart,
    FlowRole,
    ProjectSession,
    Task,
    TaskMessage,
    TaskRun,
    TaskRunState,
    TaskStatus,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.tasks.task_service import TaskService


class FlowDraftActionsTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        for patch in (
            mock.patch.object(TaskRunService, 'dispatch'),
            mock.patch.object(TaskMessageService, 'require_credit'),
        ):
            patch.start()
            self.addCleanup(patch.stop)
        cache.clear()

    def move(self, task, status: str) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=status)
        task.refresh_from_db()

    def end_turn(self, chat, state: str = TaskRunState.SUCCEEDED) -> None:
        turn = TaskRun.objects.filter(session=chat).latest('created_at')
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, state, message='' if state == TaskRunState.SUCCEEDED else 'It broke.')

    def asked(self, event: str) -> list:
        return list(NotificationReceipt.objects.filter(event_kind=event).values_list('user', flat=True))

    def test_should_have_the_planning_agent_draft_the_intent_in_the_tickets_chat(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, approved=False)

        self.move(task, TaskStatus.PLAN)

        draft = task.flow_action_runs.get(action='DraftIntent')
        self.assertEqual(draft.status, FlowActionRunStatus.RUNNING)
        self.assertEqual(draft.chat.user, self.owner)
        turn = TaskRun.objects.get(session=draft.chat)
        self.assertEqual(turn.agent_slug, TeamDuties.planner_slug())
        self.assertEqual(
            (turn.flow['role'], turn.flow['stage'], turn.flow['task']),
            (FlowRole.PLANNER, TaskStatus.PLAN, str(task.pk)),
        )
        brief = TaskMessage.objects.get(session=draft.chat)
        self.assertEqual(brief.ticket, task)
        self.assertIn('write_ticket_draft', brief.body)
        # About the ticket, not a hand-over to build it, so the planning agent reads it before Build.
        self.assertFalse(brief.brief)
        self.assertEqual(TaskMessageService.refusal_to_deliver(turn), '')
        self.assertEqual(task.status, TaskStatus.PLAN)
        self.assertEqual(task.flow_action_runs.get(action='AskIntentApproval').status, FlowActionRunStatus.RUNNING)
        self.assertEqual(self.asked(NotificationEvent.FLOW_INTENT_READY), [])

    def test_should_say_why_and_hand_the_ticket_back_when_the_planner_cannot_start(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, approved=False)

        with mock.patch.object(
            TaskMessageService,
            'require_credit',
            side_effect=TaskMutationError('There is not enough credit left.'),
        ):
            self.move(task, TaskStatus.PLAN)

        draft = task.flow_action_runs.get(action='DraftIntent')
        self.assertEqual(draft.status, FlowActionRunStatus.FAILED)
        self.assertEqual(draft.message, 'The planner could not start. There is not enough credit left.')
        task.refresh_from_db()
        self.assertEqual(task.blocked_by_agent_slug, TeamDuties.planner_slug())
        self.assertIn('move the ticket out of this stage and back', task.blocked_reason)
        self.assertEqual(self.asked(NotificationEvent.FLOW_NEEDS_YOU), [self.owner.pk])

    def test_should_give_an_unowned_ticket_to_whoever_moves_it_into_plan(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        Task.objects.filter(pk=task.pk).update(assignee_user=None)
        task.refresh_from_db()

        self.move(task, TaskStatus.PLAN)

        self.assertEqual(task.assignee_user, self.owner)
        draft = task.flow_action_runs.get(action='DraftIntent')
        self.assertEqual((draft.status, draft.chat.user), (FlowActionRunStatus.RUNNING, self.owner))

    def test_should_not_give_a_ticket_to_an_agent_that_moves_it(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        Task.objects.filter(pk=task.pk).update(assignee_user=None)
        task.refresh_from_db()
        agent = ActorContext(user=self.owner, agent_slug=TeamDuties.planner_slug())

        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=agent, task=task, status=TaskStatus.PLAN)
        task.refresh_from_db()

        self.assertIsNone(task.assignee_user)
        draft = task.flow_action_runs.get(action='DraftIntent')
        self.assertEqual(draft.status, FlowActionRunStatus.FAILED)
        self.assertIn('Assign it to someone', draft.message)

    def test_should_ask_the_owner_to_approve_the_intent_once_the_agent_wrote_it(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        self.move(task, TaskStatus.PLAN)
        chat = task.flow_action_runs.get(action='DraftIntent').chat

        FlowDraftWriter().write(
            actor=self.actor, task=task, part=FlowDraftPart.INTENT, text='Members sign in by email.'
        )
        self.end_turn(chat)

        runs = {run.action: run for run in task.flow_action_runs.all()}
        self.assertEqual(runs['DraftIntent'].status, FlowActionRunStatus.DONE)
        self.assertEqual(runs['DraftIntent'].message, 'The intent is drafted.')
        self.assertEqual(runs['AskIntentApproval'].status, FlowActionRunStatus.DONE)
        self.assertEqual(self.asked(NotificationEvent.FLOW_INTENT_READY), [self.owner.pk])

    def test_should_ask_for_approval_as_soon_as_the_intent_is_saved_with_the_turn_still_open(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        self.move(task, TaskStatus.PLAN)

        with self.captureOnCommitCallbacks(execute=True):
            FlowDraftWriter().write(
                actor=self.actor, task=task, part=FlowDraftPart.INTENT, text='Members sign in by email.'
            )

        runs = {run.action: run for run in task.flow_action_runs.all()}
        self.assertEqual(runs['DraftIntent'].status, FlowActionRunStatus.DONE)
        self.assertEqual(runs['AskIntentApproval'].status, FlowActionRunStatus.DONE)
        self.assertEqual(self.asked(NotificationEvent.FLOW_INTENT_READY), [self.owner.pk])

    def test_should_fail_the_draft_when_the_agent_wrote_nothing(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        self.move(task, TaskStatus.PLAN)
        chat = task.flow_action_runs.get(action='DraftIntent').chat

        self.end_turn(chat)

        runs = {run.action: run for run in task.flow_action_runs.all()}
        self.assertEqual(runs['DraftIntent'].status, FlowActionRunStatus.FAILED)
        self.assertIn('without writing the intent', runs['DraftIntent'].message)
        self.assertEqual(runs['AskIntentApproval'].message, 'There is no intent to approve yet.')

    def test_should_not_draft_again_a_part_already_approved(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, intent='Wanted.')

        self.move(task, TaskStatus.PLAN)

        self.assertFalse(task.flow_action_runs.filter(action__in=['DraftIntent', 'AskIntentApproval']).exists())

    def test_should_draft_the_spec_in_the_same_chat_as_the_intent(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        self.move(task, TaskStatus.PLAN)
        chat = task.flow_action_runs.get(action='DraftIntent').chat
        FlowDraftWriter().write(actor=self.actor, task=task, part=FlowDraftPart.INTENT, text='Wanted.')
        self.end_turn(chat)

        with self.captureOnCommitCallbacks(execute=True):
            FlowDraftApproval().approve(actor=self.actor, task=task, part=FlowDraftPart.INTENT)
        task.refresh_from_db()

        self.assertEqual(task.status, TaskStatus.SPECS)
        self.assertEqual(task.flow_action_runs.get(action='DraftSpec').chat, chat)
        self.assertEqual(ProjectSession.objects.filter(tickets__task=task).count(), 1)

    def test_should_leave_the_ticket_where_it_is_when_moving_on_is_off(self) -> None:
        task = self.ticket(TaskStatus.PLAN, approved=False, intent='Wanted.')
        FlowSettingsService().update(user=self.owner, project=self.project, advance_on_approval=False)

        FlowDraftApproval().approve(actor=self.actor, task=task, part=FlowDraftPart.INTENT)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.PLAN)
        self.assertIsNotNone(task.intent_approved_at)
        self.assertEqual(task.intent_approved_by, self.owner)

    def test_should_refuse_to_approve_what_is_not_written_or_not_in_its_stage(self) -> None:
        empty = self.ticket(TaskStatus.PLAN, approved=False)
        elsewhere = self.ticket(TaskStatus.BUILD, approved=False, intent='Wanted.')

        with self.assertRaisesMessage(TaskMutationError, 'Write the intent before approving it.'):
            FlowDraftApproval().approve(actor=self.actor, task=empty, part=FlowDraftPart.INTENT)
        with self.assertRaisesMessage(TaskMutationError, 'while the ticket is in Plan'):
            FlowDraftApproval().approve(actor=self.actor, task=elsewhere, part=FlowDraftPart.INTENT)

    def test_should_let_only_the_owner_or_a_manager_approve(self) -> None:
        _, someone = self.people(2)
        task = self.ticket(TaskStatus.PLAN, approved=False, intent='Wanted.')

        with self.assertRaises(PermissionDenied):
            FlowDraftApproval().approve(actor=ActorContext(user=someone), task=task, part=FlowDraftPart.INTENT)

    def test_should_take_back_an_approval_when_the_part_is_rewritten(self) -> None:
        task = self.ticket(TaskStatus.SPECS, intent='Wanted.')

        FlowDraftWriter().write(actor=self.actor, task=task, part=FlowDraftPart.SPEC, text='Build the form.')

        task.refresh_from_db()
        self.assertEqual(task.description, 'Build the form.')
        self.assertIsNone(task.spec_approved_at)
        self.assertIsNotNone(task.intent_approved_at)

    def test_should_read_both_parts_in_order_with_who_approved_them(self) -> None:
        task = self.ticket(TaskStatus.SPECS, approved=False, intent='Wanted.', intent_approved_by=self.owner)
        type(task).objects.filter(pk=task.pk).update(intent_approved_at=task.created_at)
        task.refresh_from_db()

        rows = FlowDraftReading().of(task)

        self.assertEqual([row['part'] for row in rows], [FlowDraftPart.INTENT, FlowDraftPart.SPEC])
        self.assertEqual(rows[0]['text'], 'Wanted.')
        self.assertTrue(rows[0]['approved_by_name'])
        self.assertIsNone(rows[1]['approved_at'])

    def test_should_start_the_teammate_in_the_tickets_chat(self) -> None:
        from apps.ai.agent_registry import agent_registry

        teammate = next(iter(agent_registry.teammates))
        type(self.project).objects.filter(pk=self.project.pk).update(ai_teammates_enabled=True)
        task = self.ticket(TaskStatus.SPECS, assignee_agent_slug=teammate)
        chat = TicketWorkspace().chat(task)

        self.move(task, TaskStatus.BUILD)

        self.assertEqual(task.flow_action_runs.get(action='StartTeammate').chat, chat)
        self.assertEqual(TaskRun.objects.get(session=chat).agent_slug, teammate)

    def test_should_tell_open_pages_when_a_part_is_written_or_approved(self) -> None:
        task = self.ticket(TaskStatus.PLAN, approved=False)
        FlowSettingsService().update(user=self.owner, project=self.project, advance_on_approval=False)

        with mock.patch('apps.realtime_v2.RealtimeBus.sprint.publish') as publish:
            with self.captureOnCommitCallbacks(execute=True):
                FlowDraftWriter().write(actor=self.actor, task=task, part=FlowDraftPart.INTENT, text='Wanted.')
            with self.captureOnCommitCallbacks(execute=True):
                FlowDraftApproval().approve(actor=self.actor, task=task, part=FlowDraftPart.INTENT)

        drafted = [call.kwargs for call in publish.call_args_list if call.args[1:2] == ('flow_draft',)]
        self.assertEqual(drafted, [{'task_id': str(task.pk), 'part': 'intent'}] * 2)

    def test_should_wait_out_the_teammates_turn_before_drafting_again(self) -> None:
        from apps.ai.agent_registry import agent_registry
        from apps.sprints.utils.enums import TaskRunKind

        teammate = next(iter(agent_registry.teammates))
        task = self.ticket(TaskStatus.BUILD, assignee_agent_slug=teammate)
        type(task).objects.filter(pk=task.pk).update(intent_approved_at=None)
        task.refresh_from_db()
        chat = TicketWorkspace().chat(task)
        working = TaskRunService().queue(chat, TaskRunKind.TURN, agent_slug=teammate)
        TaskRun.objects.filter(pk=working.pk).update(state=TaskRunState.RUNNING)

        # The teammate is asked to stop, and its turn is still under way as the ticket enters Plan.
        with mock.patch.object(TaskRunService, 'stop'):
            self.move(task, TaskStatus.PLAN)

        draft = task.flow_action_runs.get(action='DraftIntent')
        self.assertEqual(
            (draft.status, draft.turn_id, draft.waits_out), (FlowActionRunStatus.RUNNING, working.pk, True)
        )

        working.refresh_from_db()
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(working, TaskRunState.CANCELLED, message='Stopped.')

        draft.refresh_from_db()
        drafting = TaskRun.objects.filter(session=chat).exclude(pk=working.pk).get()
        self.assertEqual(
            (draft.status, draft.turn_id, draft.waits_out), (FlowActionRunStatus.RUNNING, drafting.pk, False)
        )
        self.assertEqual(drafting.agent_slug, TeamDuties.planner_slug())

    def test_should_end_the_planners_waiting_session_before_the_teammate_starts(self) -> None:
        from apps.sprints.models.run_phase import RunPhase

        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        self.move(task, TaskStatus.PLAN)
        planning = TaskRun.objects.get(session=task.flow_action_runs.get(action='DraftIntent').chat)
        TaskRun.objects.filter(pk=planning.pk).update(state=TaskRunState.RUNNING, phase=RunPhase.READY)

        waiting = TicketChats.make_room(task, 'someone-else')
        planning.refresh_from_db()

        self.assertIsNotNone(planning.end_asked_at)
        self.assertTrue(waiting.waits_out)
        self.assertIsNone(TicketChats.make_room(task, planning.agent_slug, FlowRole.PLANNER))

    def test_should_not_hand_the_planners_open_session_to_another_part_played_by_the_same_agent(self) -> None:
        from apps.sprints.models.run_phase import RunPhase

        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        self.move(task, TaskStatus.PLAN)
        planning = TaskRun.objects.get(session=task.flow_action_runs.get(action='DraftIntent').chat)
        TaskRun.objects.filter(pk=planning.pk).update(state=TaskRunState.RUNNING, phase=RunPhase.READY)

        waiting = TicketChats.make_room(task, planning.agent_slug, FlowRole.REVIEWER)
        planning.refresh_from_db()

        self.assertIsNotNone(planning.end_asked_at)
        self.assertTrue(waiting.waits_out)

    def test_should_list_each_move_with_the_actions_it_set_off_and_who_made_it(self) -> None:
        from apps.sprints.flow.services.moves import FlowTicketMoves

        task = self.ticket(TaskStatus.BACKLOG, approved=False)

        self.move(task, TaskStatus.PLAN)

        move = FlowTicketMoves().of([task])[-1]
        self.assertEqual((move.from_status, move.to_status), (TaskStatus.BACKLOG, TaskStatus.PLAN))
        self.assertTrue(move.by_name)
        self.assertEqual([run.action for run in move.runs], ['DraftIntent', 'AskIntentApproval'])

    def test_should_show_a_chat_the_moves_of_its_tickets_and_nobody_else(self) -> None:
        from django.urls import reverse
        from rest_framework.test import APIClient

        from apps.sprints.services.__tests__._factories import seed_user

        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        self.move(task, TaskStatus.PLAN)
        url = reverse('flow-chat-moves', args=[TicketWorkspace().find(task).pk])
        client = APIClient()

        client.force_authenticate(self.owner)
        moves = client.get(url).json()
        client.force_authenticate(seed_user('someone@example.com'))

        self.assertEqual(moves[-1]['to_status'], TaskStatus.PLAN)
        self.assertEqual(moves[-1]['runs'][0]['action'], 'DraftIntent')
        self.assertEqual(client.get(url).status_code, 404)
