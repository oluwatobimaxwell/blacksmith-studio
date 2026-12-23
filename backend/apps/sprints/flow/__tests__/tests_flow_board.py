"""A Flow board's columns, what waits for room, and who each ticket waits on."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.utils import timezone

from apps.sprints.models import FlowWaitReason, Task, TaskStatus, TaskStatusChange, TestLeft
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services import FlowBoard
from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute
from apps.sprints.services.tasks.stage_routes.stage_route import StageRoute


class FlowBoardTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)

    def read(self):
        return FlowBoard().read(self.project)

    def column(self, view, stage: str):
        return next(column for column in view.stages if column.stage == stage)

    def test_should_count_each_column_against_its_limit(self) -> None:
        self.fill(TaskStatus.BUILD, 2)
        self.ticket(TaskStatus.BACKLOG, approved=False)

        view = self.read()

        build = self.column(view, TaskStatus.BUILD)
        self.assertEqual((build.count, build.limit.limit, build.full), (2, 2, True))
        self.assertFalse(self.column(view, TaskStatus.TEST).full)
        self.assertEqual(self.column(view, TaskStatus.BACKLOG).count, 1)
        self.assertIsNone(self.column(view, TaskStatus.BACKLOG).limit)
        self.assertEqual(view.board_id, str(self.board.pk))

    def test_should_count_done_only_since_the_board_shows_it(self) -> None:
        self.ticket(TaskStatus.DONE, completed_at=timezone.now() - timedelta(days=2))
        self.ticket(TaskStatus.DONE, completed_at=timezone.now() - timedelta(days=30))

        self.assertEqual(self.column(self.read(), TaskStatus.DONE).count, 1)

    def test_should_mark_a_passed_test_ticket_waiting_for_room_while_deploy_is_full(self) -> None:
        passed = self.ticket(TaskStatus.TEST)
        with mock.patch.object(FlowStageRoute, 'test_left', return_value=TestLeft.PASSED):
            self.assertEqual(self.read().waiting_for_room, [])

            self.fill(TaskStatus.DEPLOY, 2)
            self.assertEqual(self.read().waiting_for_room, [str(passed.pk)])

    def test_should_not_mark_a_test_ticket_waiting_for_room_while_its_checks_run(self) -> None:
        checking = self.ticket(TaskStatus.TEST)
        self.fill(TaskStatus.DEPLOY, 2)
        with mock.patch.object(FlowStageRoute, 'test_left', return_value=TestLeft.CHECKS):
            view = self.read()

        self.assertEqual(view.waiting_for_room, [])
        self.assertNotIn(str(checking.pk), [wait.task_id for wait in view.waiting_on])

    def test_should_mark_a_design_ticket_waiting_for_room_only_when_it_could_enter_build(self) -> None:
        ready = self.ticket(TaskStatus.DESIGN)
        self.ticket(TaskStatus.DESIGN, approved=False)
        self.fill(TaskStatus.BUILD, 2)

        self.assertEqual(self.read().waiting_for_room, [str(ready.pk)])

    def test_should_not_mark_an_urgent_ticket_waiting_for_room_as_it_goes_in_over_the_limit(self) -> None:
        self.fill(TaskStatus.DESIGN, 2)
        self.fill(TaskStatus.BUILD, 2)
        self.fill(TaskStatus.DEPLOY, 2)
        plan = self.ticket(TaskStatus.PLAN, expedite=True)
        with mock.patch.object(FlowStageRoute, 'test_left', return_value=TestLeft.PASSED):
            for status in (TaskStatus.PLAN, TaskStatus.DESIGN, TaskStatus.TEST):
                Task.objects.filter(pk=plan.pk).update(status=status)
                self.assertNotIn(str(plan.pk), self.read().waiting_for_room)

    def test_should_not_mark_a_design_ticket_waiting_for_room_while_its_owner_has_their_share_in_deploy(self) -> None:
        other = self.people(2)[1]
        self.fill(TaskStatus.BUILD, 4, owner=other)
        self.fill(TaskStatus.DEPLOY, 2)
        mine = self.ticket(TaskStatus.DESIGN)

        self.assertNotIn(str(mine.pk), self.read().waiting_for_room)

    def test_should_say_who_each_ticket_waits_on_oldest_first(self) -> None:
        accept = self.ticket(TaskStatus.DEPLOY, needs_design_review=False)
        qa = self.ticket(TaskStatus.TEST)
        TaskStatusChange.objects.create(
            task=accept, to_status=TaskStatus.DEPLOY, changed_at=timezone.now() - timedelta(hours=1)
        )
        TaskStatusChange.objects.create(
            task=qa, to_status=TaskStatus.TEST, changed_at=timezone.now() - timedelta(days=1)
        )

        with mock.patch.object(FlowStageRoute, 'test_left', return_value=TestLeft.TEST_CASES):
            waits = self.read().waiting_on

        self.assertEqual(
            [(w.task_id, w.user_id, w.reason) for w in waits],
            [(str(qa.pk), self.owner.pk, FlowWaitReason.QA), (str(accept.pk), self.owner.pk, FlowWaitReason.ACCEPT)],
        )

    def test_should_wait_on_the_design_review_before_acceptance_in_deploy(self) -> None:
        self.ticket(TaskStatus.DEPLOY)
        with mock.patch.object(StageRoute, 'design_left', return_value=True):
            self.assertEqual([w.reason for w in self.read().waiting_on], [FlowWaitReason.DESIGN_REVIEW])


class FlowBoardTicketsTests(FlowCase):
    """The board's tickets, over HTTP and live: every one on a stage, and Done only lately, however many."""

    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        self.open = self.fill(TaskStatus.BACKLOG, 3)
        self.lately = self.ticket(TaskStatus.DONE, completed_at=timezone.now() - timedelta(days=2))
        self.long_ago = self.ticket(TaskStatus.DONE, completed_at=timezone.now() - timedelta(days=30))
        self.shown = sorted(str(t.pk) for t in (*self.open, self.lately))

    def test_should_list_only_what_the_board_shows(self) -> None:
        from rest_framework.test import APIClient

        client = APIClient()
        client.force_authenticate(self.owner)

        response = client.get('/api/tasks/', {'sprint_id': str(self.board.pk), 'on_flow_board': 'true'})

        self.assertEqual(sorted(str(row['id']) for row in response.data['results']), self.shown)

    def test_should_send_live_only_what_the_board_shows(self) -> None:
        from apps.sprints.services.live import TaskLive

        with mock.patch('apps.realtime_v2.RealtimeBus') as bus:
            TaskLive().publish_sprint(self.board.pk)

        sent = bus.task_live.publish.call_args_list[0].kwargs['tasks']
        self.assertEqual(sorted(str(row['id']) for row in sent), self.shown)
