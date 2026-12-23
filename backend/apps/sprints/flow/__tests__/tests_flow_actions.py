"""A Flow ticket blocked and cleared, marked urgent, the board's settings changed, and merging only from Deploy."""

from __future__ import annotations

from unittest import mock

from rest_framework.exceptions import PermissionDenied

from apps.github.services.merge_readiness import MergeReadiness
from apps.sprints.models import FlowSettings, SprintEvent, TaskStatus
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services import FlowBlock, FlowBoardLive, FlowLimits, FlowSettingsService, FlowUrgent
from apps.sprints.services.__tests__._factories import actor_for
from apps.sprints.services.exceptions import TaskMutationError


class FlowBlockTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)

    def test_should_keep_a_blocked_ticket_in_its_stage_with_its_reason(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD)

        FlowBlock().block(actor=self.actor, task=ticket, reason='  Waiting on the payments API key  ')

        ticket.refresh_from_db()
        self.assertEqual((ticket.status, ticket.blocked_reason), (TaskStatus.BUILD, 'Waiting on the payments API key'))
        self.assertIsNotNone(ticket.blocked_at)
        self.assertTrue(SprintEvent.objects.filter(task=ticket, payload__changes__blocked__to__isnull=False).exists())

    def test_should_clear_the_block(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD)
        FlowBlock().block(actor=self.actor, task=ticket, reason='Key')

        FlowBlock().unblock(actor=self.actor, task=ticket)

        ticket.refresh_from_db()
        self.assertEqual((ticket.blocked_reason, ticket.blocked_at), ('', None))

    def test_should_refuse_a_block_without_a_reason(self) -> None:
        with self.assertRaisesMessage(TaskMutationError, 'Say what blocks the ticket.'):
            FlowBlock().block(actor=self.actor, task=self.ticket(TaskStatus.BUILD), reason='   ')

    def test_should_refuse_to_block_a_closed_ticket(self) -> None:
        with self.assertRaises(TaskMutationError):
            FlowBlock().block(actor=self.actor, task=self.ticket(TaskStatus.DONE), reason='Key')


class FlowUrgentTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.owner, self.dev = self.people(2)

    def test_should_mark_one_ticket_urgent_at_a_time(self) -> None:
        first, second = self.ticket(TaskStatus.BUILD), self.ticket(TaskStatus.DESIGN)
        FlowUrgent().mark(actor=self.actor, task=first)

        with self.assertRaisesMessage(TaskMutationError, f'{first.code} is urgent already.'):
            FlowUrgent().mark(actor=self.actor, task=second)

        FlowUrgent().clear(actor=self.actor, task=first)
        FlowUrgent().mark(actor=self.actor, task=second)
        second.refresh_from_db()
        self.assertTrue(second.expedite)

    def test_should_let_only_a_sprint_manager_mark_a_ticket_urgent(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD, owner=self.dev)

        with self.assertRaises(PermissionDenied):
            FlowUrgent().mark(actor=actor_for(self.dev), task=ticket)

    def test_should_not_count_a_closed_urgent_ticket(self) -> None:
        self.ticket(TaskStatus.DONE, expedite=True)
        ticket = self.ticket(TaskStatus.BUILD)

        FlowUrgent().mark(actor=self.actor, task=ticket)

        ticket.refresh_from_db()
        self.assertTrue(ticket.expedite)


class FlowSettingsTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.owner, self.dev = self.people(2)

    def test_should_fix_a_stage_limit_and_send_the_board(self) -> None:
        with mock.patch.object(FlowBoardLive, 'publish') as publish, self.captureOnCommitCallbacks(execute=True):
            FlowSettingsService().update(user=self.owner, project=self.project, test_limit=7, auto_pull=True)

        self.assertEqual(FlowLimits(self.project).of(TaskStatus.TEST).limit, 7)
        self.assertTrue(FlowSettings.objects.get(project=self.project).auto_pull)
        publish.assert_called_once_with(self.project)

    def test_should_go_back_to_the_teams_number_when_the_fixed_one_is_cleared(self) -> None:
        FlowSettingsService().update(user=self.owner, project=self.project, test_limit=7)
        FlowSettingsService().update(user=self.owner, project=self.project, test_limit=None)

        self.assertEqual(FlowLimits(self.project).of(TaskStatus.TEST).limit, 4)

    def test_should_let_only_a_sprint_manager_change_the_settings(self) -> None:
        with self.assertRaises(PermissionDenied):
            FlowSettingsService().update(user=self.dev, project=self.project, test_limit=7)


class FlowMergeTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)

    def test_should_merge_a_flow_ticket_only_from_deploy(self) -> None:
        pr = mock.Mock(status='open', mergeable_state='clean')
        with (
            mock.patch.object(MergeReadiness, 'ci_refusal', return_value=None),
            mock.patch('apps.github.services.code_review.ReviewFreshness.is_stale', return_value=False),
        ):
            self.assertIn('merges from Deploy', MergeReadiness.merge_refusal(pr, self.ticket(TaskStatus.TEST)))
            self.assertIsNone(MergeReadiness.merge_refusal(pr, self.ticket(TaskStatus.DEPLOY)))
