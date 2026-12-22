"""`TaskStatusBackfill`: old tickets' history, written only where the old events prove it."""

from __future__ import annotations

from datetime import datetime

from django.test import TestCase
from django.utils import timezone

from apps.sprints.models import SprintEvent, SprintEventAction, Task, TaskStatus, TaskStatusChange
from apps.sprints.services.__tests__._factories import seed_project, seed_sprint, seed_user
from apps.sprints.services.task_history.status_stays import StatusStays
from apps.sprints.services.task_history.task_status_backfill import TaskStatusBackfill


def _at(day: int, hour: int = 9) -> datetime:
    return timezone.make_aware(datetime(2026, 11, day, hour))


class TaskStatusBackfillTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.sprint = seed_sprint(seed_project(self.user))

    def ticket(self, sprint=None, *, status: str = TaskStatus.IN_PROGRESS, created: datetime = _at(2)) -> Task:
        """A ticket written before the history was kept: no history rows of its own."""
        task = Task.objects.create(sprint=sprint or self.sprint, title='Ticket', status=status)
        Task.objects.filter(pk=task.pk).update(created_at=created)
        TaskStatusChange.objects.filter(task=task).delete()
        return task

    def event(self, action: str, *, task: Task | None = None, payload: dict | None = None, when: datetime = _at(2)):
        event = SprintEvent.objects.create(sprint=self.sprint, task=task, action=action, payload=payload or {})
        SprintEvent.objects.filter(pk=event.pk).update(created_at=when)

    def batch(self, action: str, *tasks: Task) -> None:
        self.event(action, payload={'count': len(tasks), 'tasks': [{'id': str(task.pk)} for task in tasks]})

    def started(self, task: Task, when: datetime) -> None:
        self.event(
            SprintEventAction.TASK_STATUS_CHANGED, task=task, payload={'from': 'todo', 'to': 'in_progress'}, when=when
        )

    def backfill(self) -> None:
        TaskStatusBackfill(events=SprintEvent, tasks=Task, changes=TaskStatusChange).run()

    def history(self, task: Task) -> list[tuple[str, str, datetime]]:
        return list(task.status_changes.values_list('from_status', 'to_status', 'changed_at'))

    def stays(self) -> dict[str, float]:
        stays = StatusStays().ended_within(tasks=Task.objects.all(), start=_at(1), end=_at(30))
        return {stay.status: stay.hours for stay in stays}

    def test_should_start_a_ticket_created_on_its_own_in_todo(self) -> None:
        task = self.ticket()
        self.event(SprintEventAction.TASK_CREATED, task=task)
        self.started(task, _at(3))

        self.backfill()

        self.assertEqual(self.history(task), [('', 'todo', _at(2)), ('todo', 'in_progress', _at(3))])
        self.assertEqual(self.stays(), {TaskStatus.TODO: 24.0})

    def test_should_start_tickets_named_by_a_batch_in_the_status_the_batch_wrote(self) -> None:
        created, drafted = self.ticket(), self.ticket(status=TaskStatus.DRAFT)
        self.batch(SprintEventAction.TASKS_CREATED, created)
        self.batch(SprintEventAction.TASKS_DRAFTED, drafted)

        self.backfill()

        self.assertEqual(self.history(created), [('', 'todo', _at(2))])
        self.assertEqual(self.history(drafted), [('', 'draft', _at(2))])

    def test_should_leave_a_draft_promoted_on_commit_unknown(self) -> None:
        task = self.ticket()
        self.batch(SprintEventAction.TASKS_DRAFTED, task)
        self.started(task, _at(5))

        self.backfill()

        self.assertEqual(self.stays(), {})

    def test_should_ignore_a_batch_naming_a_ticket_of_another_project(self) -> None:
        elsewhere = self.ticket(seed_sprint(seed_project(self.user, name='Other'), code='OTH'))
        self.batch(SprintEventAction.TASKS_CREATED, elsewhere)

        self.backfill()

        self.assertEqual(self.history(elsewhere), [])

    def test_should_carry_over_a_restore_as_a_move(self) -> None:
        task = self.ticket(status=TaskStatus.TODO)
        payload = {'from_status': 'cancelled', 'to_status': 'todo'}
        self.event(SprintEventAction.TASK_RESTORED, task=task, payload=payload, when=_at(4))

        self.backfill()

        self.assertEqual(self.history(task), [('cancelled', 'todo', _at(4))])
