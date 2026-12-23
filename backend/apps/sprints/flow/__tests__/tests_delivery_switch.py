from __future__ import annotations

from unittest import mock

from rest_framework.test import APIClient

from apps.ai.models import Call, CallKind, CallStatus, CallType
from apps.notifications.enums import NotificationEvent
from apps.projects.models import DeliveryMode, ProjectMembership, ProjectMode
from apps.sprints.models import FlowSettings, Goal, GoalState, SprintStatus, Task
from apps.sprints.models import TaskStatus, TaskStatusChange, TestLeft
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services import DeliverySwitch
from apps.sprints.services.__tests__._factories import seed_sprint, seed_user
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute


@mock.patch.object(FlowStageRoute, 'test_left', return_value=TestLeft.CHECKS)
class DeliverySwitchTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])
        self.running = seed_sprint(self.project, number=1, status=SprintStatus.ACTIVE, name='Payments')
        self.running.goal = 'Take card payments'
        self.running.save(update_fields=['goal'])
        self.planned = seed_sprint(self.project, number=2, status=SprintStatus.PLANNED, name='Refunds')
        self.kickoff = Call.objects.create(
            user=self.owner,
            project=self.project,
            kind=CallKind.GROUP,
            type=CallType.SCHEDULED,
            status=CallStatus.SCHEDULED,
            ceremony_kind='sprint_kickoff',
        )
        self.planned.kickoff_call = self.kickoff
        self.planned.save(update_fields=['kickoff_call'])

    def sprint_ticket(self, sprint, status: str, **fields) -> Task:
        self._numbers += 1
        return Task.objects.create(
            sprint=sprint, code=f'T-{self._numbers}', title=f'Ticket {self._numbers}', status=status, **fields
        )

    def switch(self):
        with self.captureOnCommitCallbacks(execute=True):
            return DeliverySwitch().switch(actor=self.actor, project=self.project)

    def test_should_preview_every_change_without_making_one(self, _test_left) -> None:
        self.sprint_ticket(self.running, TaskStatus.TODO, description='The checkout form')
        self.sprint_ticket(self.planned, TaskStatus.TODO)

        plan = DeliverySwitch().preview(user=self.owner, project=self.project)

        self.assertEqual(plan.to, DeliveryMode.FLOW)
        self.assertEqual(plan.refusal, '')
        self.assertEqual([sprint.name for sprint in plan.goals_from], ['Payments', 'Refunds'])
        self.assertEqual(plan.tickets_by_status(), [(TaskStatus.DESIGN, 1), (TaskStatus.BACKLOG, 1)])
        self.assertEqual(plan.call_ids, [self.kickoff.pk])
        self.project.refresh_from_db()
        self.assertEqual(self.project.delivery_mode, DeliveryMode.SPRINT)
        self.assertFalse(Goal.objects.exists())

    def test_should_put_each_open_ticket_on_the_board_at_its_stage(self, _test_left) -> None:
        specced = self.sprint_ticket(self.running, TaskStatus.TODO, description='The checkout form')
        unspecced = self.sprint_ticket(self.running, TaskStatus.TODO)
        later = self.sprint_ticket(self.planned, TaskStatus.TODO)
        waiting = self.sprint_ticket(self.board, TaskStatus.TODO)
        building = self.sprint_ticket(self.running, TaskStatus.IN_PROGRESS)
        reviewing = self.sprint_ticket(self.running, TaskStatus.IN_REVIEW)
        looking = self.sprint_ticket(self.running, TaskStatus.DESIGN_REVIEW)

        self.switch()

        expected = {
            specced: TaskStatus.DESIGN,
            unspecced: TaskStatus.PLAN,
            later: TaskStatus.BACKLOG,
            waiting: TaskStatus.BACKLOG,
            building: TaskStatus.BUILD,
            reviewing: TaskStatus.TEST,
            looking: TaskStatus.DEPLOY,
        }
        for task, status in expected.items():
            task.refresh_from_db()
            with self.subTest(task=task.code):
                self.assertEqual((task.status, task.sprint_id, task.code), (status, self.board.pk, task.code))
        self.assertEqual(specced.spec_approved_by, self.owner)
        self.assertIsNone(unspecced.spec_approved_at)
        # The board reads how long a ticket has sat in its stage from its status history.
        self.assertTrue(
            TaskStatusChange.objects.filter(
                task=building, from_status=TaskStatus.IN_PROGRESS, to_status=TaskStatus.BUILD
            ).exists()
        )

    def test_should_move_a_ticket_whose_checks_passed_to_deploy(self, test_left) -> None:
        test_left.return_value = TestLeft.PASSED
        reviewed = self.sprint_ticket(self.running, TaskStatus.IN_REVIEW)

        self.switch()

        reviewed.refresh_from_db()
        self.assertEqual(reviewed.status, TaskStatus.DEPLOY)

    def test_should_give_a_blocked_ticket_the_stage_it_was_blocked_from(self, _test_left) -> None:
        stuck = self.sprint_ticket(self.running, TaskStatus.BLOCKED)
        TaskStatusChange.objects.create(task=stuck, from_status=TaskStatus.IN_REVIEW, to_status=TaskStatus.BLOCKED)
        unknown = self.sprint_ticket(self.running, TaskStatus.BLOCKED)

        self.switch()

        stuck.refresh_from_db()
        unknown.refresh_from_db()
        self.assertEqual(
            (stuck.status, stuck.blocked_reason), (TaskStatus.TEST, 'Blocked before the project moved to Flow.')
        )
        self.assertEqual(unknown.status, TaskStatus.BUILD)
        self.assertIsNotNone(unknown.blocked_at)

    def test_should_leave_finished_drafted_and_cancelled_tickets_where_they_are(self, _test_left) -> None:
        kept = [
            self.sprint_ticket(self.running, status)
            for status in (TaskStatus.DONE, TaskStatus.DRAFT, TaskStatus.CANCELLED)
        ]

        self.switch()

        for task in kept:
            task.refresh_from_db()
            self.assertEqual(task.sprint_id, self.running.pk)

    def test_should_turn_sprints_into_goals_and_close_them(self, _test_left) -> None:
        moved = self.sprint_ticket(self.running, TaskStatus.IN_PROGRESS)

        self.switch()

        goal = Goal.objects.get(from_sprint=self.running)
        self.assertEqual((goal.title, goal.outcome, goal.state), ('Payments', 'Take card payments', GoalState.OPEN))
        moved.refresh_from_db()
        self.assertEqual(moved.goal, goal)
        self.running.refresh_from_db()
        self.planned.refresh_from_db()
        self.kickoff.refresh_from_db()
        self.assertEqual((self.running.status, self.planned.status), (SprintStatus.COMPLETED, SprintStatus.ARCHIVED))
        self.assertEqual(self.kickoff.status, CallStatus.CANCELLED)

    def test_should_record_the_switch_and_send_one_notice_of_its_own(self, _test_left) -> None:
        member = seed_user('member@example.com')
        ProjectMembership.objects.get_or_create(project=self.project, user=member)
        with mock.patch('apps.notifications.services.NotificationService.notify') as notify:
            self.switch()

        self.project.refresh_from_db()
        self.assertEqual(self.project.delivery_mode, DeliveryMode.FLOW)
        self.assertEqual(FlowSettings.objects.get(project=self.project).switched_by, self.owner)
        events = [call.kwargs['event'] for call in notify.call_args_list]
        self.assertEqual(events, [NotificationEvent.PROJECT_DELIVERY_SWITCHED])
        self.assertEqual(notify.call_args.kwargs['user'], member)

    def test_should_take_every_ticket_back_to_its_sprint(self, _test_left) -> None:
        building = self.sprint_ticket(self.running, TaskStatus.IN_PROGRESS)
        later = self.sprint_ticket(self.planned, TaskStatus.TODO)
        waiting = self.sprint_ticket(self.board, TaskStatus.TODO)
        self.switch()
        raised = self.ticket(TaskStatus.MAINTAIN)
        self.project.refresh_from_db()

        plan = self.switch()

        self.assertEqual(plan.to, DeliveryMode.SPRINT)
        for task, sprint, status in (
            (building, self.running, TaskStatus.IN_PROGRESS),
            (later, self.planned, TaskStatus.TODO),
            (waiting, self.board, TaskStatus.TODO),
            (raised, self.board, TaskStatus.TODO),
        ):
            task.refresh_from_db()
            with self.subTest(task=task.code):
                self.assertEqual((task.sprint_id, task.status), (sprint.pk, status))
        self.running.refresh_from_db()
        self.planned.refresh_from_db()
        self.assertEqual((self.running.status, self.planned.status), (SprintStatus.ACTIVE, SprintStatus.PLANNED))
        self.assertFalse(Goal.objects.filter(state=GoalState.OPEN).exists())
        self.assertEqual(plan.kept_on_backlog(), 2)
        self.project.refresh_from_db()
        self.assertEqual(self.project.delivery_mode, DeliveryMode.SPRINT)

    def test_should_lose_no_ticket_going_to_flow_and_back(self, _test_left) -> None:
        for status in (
            TaskStatus.TODO,
            TaskStatus.IN_PROGRESS,
            TaskStatus.IN_REVIEW,
            TaskStatus.BLOCKED,
            TaskStatus.DONE,
        ):
            self.sprint_ticket(self.running, status)
        before = Task.objects.filter(sprint__project=self.project).count()

        self.switch()
        self.project.refresh_from_db()
        self.switch()

        self.assertEqual(Task.objects.filter(sprint__project=self.project).count(), before)

    def test_should_refuse_a_learning_project(self, _test_left) -> None:
        self.project.mode = ProjectMode.APPRENTICESHIP
        self.project.save(update_fields=['mode'])

        self.assertEqual(
            DeliverySwitch().preview(user=self.owner, project=self.project).refusal,
            'A learning project runs in sprints.',
        )
        with self.assertRaisesMessage(TaskMutationError, 'A learning project runs in sprints.'):
            self.switch()
        self.project.refresh_from_db()
        self.assertEqual(self.project.delivery_mode, DeliveryMode.SPRINT)


@mock.patch.object(FlowStageRoute, 'test_left', return_value=TestLeft.CHECKS)
class DeliverySwitchApiTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.client = APIClient()
        self.client.force_authenticate(self.owner)
        self.url = f'/api/flow/{self.project.pk}/switch/'

    def test_should_preview_and_then_switch_back_to_sprints(self, _test_left) -> None:
        self.ticket(TaskStatus.BUILD)

        preview = self.client.get(self.url)
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(preview.data['to'], DeliveryMode.SPRINT)
        self.assertEqual(preview.data['tickets'], [{'status': TaskStatus.IN_PROGRESS, 'count': 1}])

        with self.captureOnCommitCallbacks(execute=True):
            switched = self.client.post(self.url)
        self.assertEqual(switched.status_code, 200)
        self.assertFalse(self.client.get(f'/api/projects/{self.project.pk}/').data['is_flow'])

    def test_should_refuse_somebody_who_does_not_plan_the_work(self, _test_left) -> None:
        with mock.patch('apps.projects.access.ProjectAccess.can_manage_sprints', return_value=False):
            self.assertIn('Only somebody', self.client.get(self.url).data['refusal'])
            refused = self.client.post(self.url)

        self.assertEqual(refused.status_code, 400)
        self.assertTrue(self.client.get(f'/api/projects/{self.project.pk}/').data['is_flow'])
