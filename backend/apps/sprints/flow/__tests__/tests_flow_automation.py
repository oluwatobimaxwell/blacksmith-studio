"""Flow automation, step one: the stages switched on, Plan filled from Backlog for tickets with a person to answer for
them, and a ticket an agent hands back waiting on that person."""

from __future__ import annotations

from unittest import mock

from apps.notifications.enums import NotificationEvent
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.serializers.flow_settings_serializer import FlowSettingsSerializer
from apps.sprints.flow.services import FlowAutoPull, FlowBlock, FlowBoard
from apps.sprints.flow.services.pulls import PullIntoPlan
from apps.sprints.models import FlowSettings, FlowWaitReason, Task, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError


class FlowAutomationTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.placeholder_actions()
        self.settings = FlowSettings.objects.create(project=self.project, automatic_stages=['plan'])

    def test_should_pull_the_top_backlog_ticket_into_an_automatic_plan(self) -> None:
        first = self.ticket(TaskStatus.BACKLOG, approved=False, order=1)

        self.assertGreaterEqual(FlowAutoPull().run(self.project), 1)

        first.refresh_from_db()
        self.assertEqual(first.status, TaskStatus.PLAN)

    def test_should_leave_a_ticket_with_no_person_assigned_in_backlog(self) -> None:
        nobodys = self.ticket(TaskStatus.BACKLOG, approved=False)
        Task.objects.filter(pk=nobodys.pk).update(assignee_user=None)

        FlowAutoPull().run(self.project)

        nobodys.refresh_from_db()
        self.assertEqual(nobodys.status, TaskStatus.BACKLOG)

    def test_should_pull_nothing_into_plan_while_plan_is_not_automatic(self) -> None:
        FlowSettings.objects.filter(pk=self.settings.pk).update(automatic_stages=[], auto_pull=True)
        waiting = self.ticket(TaskStatus.BACKLOG, approved=False)

        FlowAutoPull().run(self.project)

        waiting.refresh_from_db()
        self.assertEqual(waiting.status, TaskStatus.BACKLOG)

    def test_should_not_run_a_stage_for_a_blocked_ticket_or_one_whose_owner_left(self) -> None:
        blocked = self.ticket(TaskStatus.BACKLOG, approved=False)
        Task.objects.filter(pk=blocked.pk).update(blocked_at=blocked.created_at, blocked_reason='Waiting on legal')
        blocked.refresh_from_db()
        gone = self.ticket(TaskStatus.BACKLOG, approved=False)
        self.people(1)
        self.project.memberships.filter(user=self.owner).update(removed_at=gone.created_at)

        self.assertEqual((PullIntoPlan().takes(blocked), PullIntoPlan().takes(gone)), (False, False))

    def test_should_hand_a_ticket_back_to_its_owner_waiting_on_them_and_telling_them(self) -> None:
        ticket = self.ticket(TaskStatus.PLAN, approved=False)
        agent = ActorContext(user=self.owner, agent_slug='reviewer')

        with mock.patch('apps.notifications.services.NotificationService.notify') as notify:
            with self.captureOnCommitCallbacks(execute=True):
                FlowBlock().hand_back(
                    actor=agent, task=ticket, reason='The ticket does not say which users this is for.'
                )

        ticket.refresh_from_db()
        self.assertEqual(ticket.blocked_by_agent_slug, 'reviewer')
        waits = FlowBoard().read(self.project).waiting_on
        self.assertEqual([(w.task_id, w.reason) for w in waits], [(str(ticket.pk), FlowWaitReason.NEEDS_YOU)])
        self.assertEqual(notify.call_args.kwargs['event'], NotificationEvent.FLOW_NEEDS_YOU)

    def test_should_let_the_owner_take_it_from_there_by_unblocking_it(self) -> None:
        ticket = self.ticket(TaskStatus.PLAN, approved=False)
        FlowBlock().hand_back(
            actor=ActorContext(user=self.owner, agent_slug='reviewer'), task=ticket, reason='Unclear.'
        )

        FlowBlock().unblock(actor=ActorContext(user=self.owner), task=ticket)

        ticket.refresh_from_db()
        self.assertEqual((ticket.blocked_at, ticket.blocked_by_agent_slug), (None, ''))

    def test_should_refuse_a_hand_back_from_a_person(self) -> None:
        ticket = self.ticket(TaskStatus.PLAN, approved=False)

        with self.assertRaises(TaskMutationError):
            FlowBlock().hand_back(actor=ActorContext(user=self.owner), task=ticket, reason='Unclear.')

    def test_should_keep_the_automatic_stages_in_the_boards_order_and_refuse_build(self) -> None:
        ordered = FlowSettingsSerializer(data={'automatic_stages': ['deploy', 'plan', 'plan']})
        build = FlowSettingsSerializer(data={'automatic_stages': ['build']})

        self.assertTrue(ordered.is_valid())
        self.assertEqual(ordered.validated_data['automatic_stages'], ['plan', 'deploy'])
        self.assertFalse(build.is_valid())
