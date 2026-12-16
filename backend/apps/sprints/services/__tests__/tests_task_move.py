"""Moving tickets between a project's sprints."""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.sprints.models import SprintEvent, SprintEventAction, SprintStatus, Task, TaskStatus
from apps.sprints.models.task_dependency import TaskDependency
from apps.sprints.services.exceptions import SprintTransitionError
from apps.sprints.services.tasks.task_move import TaskMove
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint, seed_user


class TaskMoveTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.project = seed_project(self.user)
        self.source = seed_sprint(self.project, number=1, status=SprintStatus.ACTIVE)
        self.target = seed_sprint(
            self.project, number=2, status=SprintStatus.PLANNED, start=date(2026, 6, 1), end=date(2026, 6, 15),
        )

    def move(self, *tasks: Task, target=None) -> list[Task]:
        return TaskMove().move(actor=actor_for(self.user), tasks=list(tasks), target=target or self.target)

    def test_should_move_tickets_to_the_end_of_the_sprint_keeping_code_and_status(self) -> None:
        Task.objects.create(sprint=self.target, title='Already there', order=5000)
        t1 = Task.objects.create(sprint=self.source, title='T1', code='A-001', status=TaskStatus.IN_PROGRESS, order=1000)
        t2 = Task.objects.create(sprint=self.source, title='T2', code='A-002', status=TaskStatus.BLOCKED, order=2000)

        moved = self.move(t1, t2)

        t1.refresh_from_db()
        t2.refresh_from_db()
        self.assertEqual([t.pk for t in moved], [t1.pk, t2.pk])
        self.assertEqual((t1.sprint_id, t1.code, t1.status, t1.order), (self.target.pk, 'A-001', TaskStatus.IN_PROGRESS, 6000))
        self.assertEqual((t2.sprint_id, t2.order), (self.target.pk, 7000))

    def test_should_record_each_move_on_the_sprint_it_left(self) -> None:
        task = Task.objects.create(sprint=self.source, title='T')

        self.move(task)

        event = SprintEvent.objects.get(action=SprintEventAction.TASK_CARRIED_OVER)
        self.assertEqual(event.sprint_id, self.source.pk)
        self.assertEqual(event.payload['to_sprint_id'], str(self.target.pk))
        self.assertEqual(event.payload['to_sprint_name'], self.target.name)

    def test_should_drop_a_dependency_on_a_ticket_left_behind_and_keep_one_moving_with_it(self) -> None:
        moving, together, behind = (Task.objects.create(sprint=self.source, title=t) for t in ('Moving', 'Together', 'Behind'))
        TaskDependency.objects.create(task=moving, depends_on=behind)
        TaskDependency.objects.create(task=behind, depends_on=moving)
        TaskDependency.objects.create(task=together, depends_on=moving)

        self.move(moving, together)

        self.assertEqual(list(TaskDependency.objects.values_list('task_id', 'depends_on_id')), [(together.pk, moving.pk)])

    def test_should_leave_a_ticket_already_on_the_sprint_alone(self) -> None:
        task = Task.objects.create(sprint=self.target, title='T', order=3000)

        self.assertEqual(self.move(task), [])
        task.refresh_from_db()
        self.assertEqual(task.order, 3000)
        self.assertFalse(SprintEvent.objects.exists())

    def test_should_refuse_a_sprint_that_is_over(self) -> None:
        done_sprint = seed_sprint(
            self.project, number=3, status=SprintStatus.COMPLETED, start=date(2026, 7, 1), end=date(2026, 7, 15),
        )
        task = Task.objects.create(sprint=self.source, title='T')

        with self.assertRaises(SprintTransitionError):
            self.move(task, target=done_sprint)

    def test_should_refuse_a_done_ticket_and_one_on_another_project(self) -> None:
        done = Task.objects.create(sprint=self.source, title='Shipped', status=TaskStatus.DONE)
        other_sprint = seed_sprint(seed_project(self.user, name='Other'), number=1, status=SprintStatus.ACTIVE)
        elsewhere = Task.objects.create(sprint=other_sprint, title='Elsewhere')

        for task in (done, elsewhere):
            with self.subTest(task=task.title), self.assertRaises(SprintTransitionError):
                self.move(task)
        done.refresh_from_db()
        self.assertEqual(done.sprint_id, self.source.pk)
