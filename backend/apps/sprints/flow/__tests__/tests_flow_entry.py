"""`FlowEntry`, through every status change: what each stage needs, and room in it."""

from __future__ import annotations

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.projects.models import DeliveryMode
from apps.sprints.models import SprintStatus, Task, TaskDependency, TaskStatus
from apps.sprints.services.__tests__._factories import seed_sprint
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.flow.services import StageFull
from apps.sprints.services.tasks.task_service import TaskService


class FlowEntryTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        self.tasks = TaskService()

    def move(self, task: Task, status: str, **options) -> Task:
        return self.tasks.set_task_status(actor=self.actor, task=task, status=status, **options)

    def test_should_refuse_a_full_stage_and_name_what_to_finish(self) -> None:
        building = self.fill(TaskStatus.BUILD, 2)

        with self.assertRaises(StageFull) as refused:
            self.move(self.ticket(), TaskStatus.BUILD)

        detail = refused.exception.detail()
        self.assertEqual(
            {key: detail[key] for key in ('code', 'stage', 'count', 'limit')},
            {'code': 'stage_full', 'stage': TaskStatus.BUILD, 'count': 2, 'limit': 2},
        )
        self.assertEqual(sorted(detail['tickets']), sorted(task.code for task in building))

    def test_should_give_the_last_place_to_one_and_refuse_the_next(self) -> None:
        self.ticket(TaskStatus.BUILD)
        first, second = self.ticket(), self.ticket()

        self.move(first, TaskStatus.BUILD)

        with self.assertRaises(StageFull):
            self.move(second, TaskStatus.BUILD)

    def test_should_let_work_flow_sends_back_into_a_full_build(self) -> None:
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        self.fill(TaskStatus.BUILD, 2)
        returned = self.ticket(TaskStatus.TEST)

        TaskStageRouter.carry(returned, TaskStatus.BUILD)

        returned.refresh_from_db()
        self.assertEqual(returned.status, TaskStatus.BUILD)
        with self.assertRaises(StageFull):
            self.move(self.ticket(), TaskStatus.BUILD)

    def test_should_hold_a_card_a_person_drags_back_into_a_full_build(self) -> None:
        self.fill(TaskStatus.BUILD, 2)
        dragged = self.ticket(TaskStatus.TEST)

        with self.assertRaises(StageFull):
            self.move(dragged, TaskStatus.BUILD)

    def test_should_hold_work_moving_on_into_a_full_stage_though_its_pull_request_merged(self) -> None:
        from apps.github.models import PullRequest, PullRequestStatus
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        self.fill(TaskStatus.DEPLOY, 2)
        tested = self.ticket(TaskStatus.TEST, github_pr_number=7)
        PullRequest.objects.create(project=self.project, task=tested, pr_number=7, status=PullRequestStatus.MERGED)

        with self.assertRaises(StageFull):
            TaskStageRouter.carry(tested, TaskStatus.DEPLOY)

    def test_should_let_an_urgent_ticket_in_over_the_limit(self) -> None:
        self.fill(TaskStatus.BUILD, 2)

        urgent = self.move(self.ticket(expedite=True), TaskStatus.BUILD)

        self.assertEqual(urgent.status, TaskStatus.BUILD)

    def test_should_refuse_a_second_urgent_ticket(self) -> None:
        self.ticket(expedite=True)

        with self.assertRaises(IntegrityError), transaction.atomic():
            self.ticket(expedite=True)

    def test_should_hold_a_ticket_whose_owner_has_two_waiting_in_deploy(self) -> None:
        self.fill(TaskStatus.DEPLOY, 2)

        with self.assertRaisesMessage(TaskMutationError, 'waiting in Deploy'):
            self.move(self.ticket(), TaskStatus.BUILD)

    def test_should_send_work_back_from_deploy_while_its_owner_has_two_there(self) -> None:
        returned, _ = self.fill(TaskStatus.DEPLOY, 2)

        TaskService().set_task_status(actor=self.actor, task=returned, status=TaskStatus.BUILD)

        returned.refresh_from_db()
        self.assertEqual(returned.status, TaskStatus.BUILD)

    def test_should_read_the_status_afresh_so_a_stale_copy_cannot_pass_as_sent_back(self) -> None:
        self.fill(TaskStatus.BUILD, 2)
        stale = self.ticket(TaskStatus.DEPLOY)
        Task.objects.filter(pk=stale.pk).update(status=TaskStatus.BACKLOG)

        with self.assertRaises(StageFull):
            TaskService().set_task_status(actor=self.actor, task=stale, status=TaskStatus.BUILD)

        stale.refresh_from_db()
        self.assertEqual(stale.status, TaskStatus.BACKLOG)

    def test_should_read_the_owner_afresh_so_a_stale_copy_cannot_take_an_ownerless_ticket_into_build(self) -> None:
        stale = self.ticket()
        TaskService().assign_task(actor=self.actor, task=Task.objects.get(pk=stale.pk), user_id=None)

        with self.assertRaisesMessage(TaskMutationError, 'Give this ticket an owner'):
            TaskService().set_task_status(actor=self.actor, task=stale, status=TaskStatus.BUILD)

    def test_should_not_let_a_stale_urgent_flag_past_a_full_build(self) -> None:
        self.fill(TaskStatus.BUILD, 2)
        stale = self.ticket()
        stale.expedite = True

        with self.assertRaises(StageFull):
            TaskService().set_task_status(actor=self.actor, task=stale, status=TaskStatus.BUILD)

    def test_should_take_a_ticket_whose_owner_has_room(self) -> None:
        other = self.people(2)[1]
        self.fill(TaskStatus.DEPLOY, 2)

        moved = self.move(self.ticket(owner=other), TaskStatus.BUILD)

        self.assertEqual(moved.status, TaskStatus.BUILD)

    def test_should_need_an_approved_intent_for_design_and_spec_for_build(self) -> None:
        with self.assertRaisesMessage(TaskMutationError, 'Approve the intent'):
            self.move(self.ticket(TaskStatus.PLAN, approved=False), TaskStatus.SPECS)
        with self.assertRaisesMessage(TaskMutationError, 'Approve the spec'):
            self.move(self.ticket(TaskStatus.SPECS, approved=False), TaskStatus.BUILD)

    def test_should_need_an_owner_and_finished_dependencies_for_build(self) -> None:
        unowned = Task.objects.create(
            sprint=self.board, title='Nobody', status=TaskStatus.SPECS, spec_approved_at=timezone.now()
        )
        with self.assertRaisesMessage(TaskMutationError, 'owner'):
            self.move(unowned, TaskStatus.BUILD)

        waiting = self.ticket()
        first = self.ticket(TaskStatus.BUILD)
        TaskDependency.objects.create(task=waiting, depends_on=first)
        with self.assertRaisesMessage(TaskMutationError, first.code):
            self.move(waiting, TaskStatus.BUILD)

    def test_should_refuse_the_statuses_flow_has_no_column_for(self) -> None:
        for status in (TaskStatus.TODO, TaskStatus.BLOCKED):
            with self.subTest(status=status), self.assertRaisesMessage(TaskMutationError, 'Flow has no'):
                self.move(self.ticket(TaskStatus.BUILD), status)

    def test_should_move_freely_inside_one_stage_and_out_to_cancelled(self) -> None:
        self.fill(TaskStatus.TEST, 2)
        reviewed = self.ticket(TaskStatus.TEST)

        self.assertEqual(self.move(reviewed, TaskStatus.CANCELLED).status, TaskStatus.CANCELLED)

    def test_should_keep_a_sprint_ticket_out_of_flow_statuses(self) -> None:
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])
        sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='Sprint work', status=TaskStatus.TODO)

        for status in (TaskStatus.BACKLOG, TaskStatus.SPECS, TaskStatus.DEPLOY):
            with self.subTest(status=status), self.assertRaisesMessage(TaskMutationError, 'Only a Flow project'):
                TaskService().set_task_status(actor=self.actor, task=task, status=status)
