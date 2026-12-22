"""`StatusStays` over the history the real ticket writers record: commit, restore, status changes and moves."""

from __future__ import annotations

from datetime import date, datetime

from django.utils import timezone

from apps.projects.services import ProjectDashboardQuery, ProjectDashboardService
from apps.sprints.models import SprintStatus, Task, TaskStatus, TaskStatusChange
from apps.sprints.services.__tests__._factories import seed_sprint
from apps.sprints.services.__tests__._studio_case import StudioCase
from apps.sprints.services.sprint.sprint_service import SprintService
from apps.sprints.services.task_history.status_stays import StatusStays
from apps.sprints.services.tasks.task_move import TaskMove
from apps.sprints.services.tasks.task_service import TaskService


def _at(day: int, hour: int = 9) -> datetime:
    return timezone.make_aware(datetime(2026, 11, day, hour))


class StatusStaysTests(StudioCase):
    def stamp(self, task: Task, when: datetime) -> None:
        """Dates the ticket's newest history row: the services write it at `now`."""
        latest = TaskStatusChange.objects.filter(task=task).order_by('-changed_at', '-id').first()
        TaskStatusChange.objects.filter(pk=latest.pk).update(changed_at=when)

    def stays(self, start: datetime, end: datetime) -> dict[str, float]:
        stays = StatusStays().ended_within(tasks=Task.objects.all(), start=start, end=end)
        return {stay.status: stay.hours for stay in stays}

    def committed_and_started(self) -> Task:
        sprint = self.planned()
        task = sprint.tasks.get()
        self.stamp(task, _at(2))
        sprint = self.studio.commit(actor=self.actor, sprint=sprint)
        self.stamp(task, _at(5))
        SprintService().start_sprint(actor=self.actor, sprint=sprint)
        task = Task.objects.get(pk=task.pk)
        TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.IN_PROGRESS)
        self.stamp(task, _at(6))
        return task

    def test_should_start_todo_when_the_sprint_is_committed_not_when_the_ticket_was_drafted(self) -> None:
        self.committed_and_started()

        self.assertEqual(self.stays(_at(1), _at(30)), {TaskStatus.DRAFT: 72.0, TaskStatus.TODO: 24.0})

    def test_should_keep_a_commit_made_before_the_window_as_the_start_of_todo(self) -> None:
        self.committed_and_started()

        self.assertEqual(self.stays(_at(6, 0), _at(30)), {TaskStatus.TODO: 24.0})

    def test_should_start_todo_when_a_cancelled_ticket_is_restored(self) -> None:
        task = self.committed_and_started()
        tasks = TaskService()
        tasks.cancel_task(actor=self.actor, task=task)
        self.stamp(task, _at(7))
        tasks.restore_task(actor=self.actor, task=task)
        self.stamp(task, _at(14))
        tasks.set_task_status(actor=self.actor, task=task, status=TaskStatus.IN_PROGRESS)
        self.stamp(task, _at(15))

        self.assertEqual(self.stays(_at(13), _at(30)), {TaskStatus.CANCELLED: 168.0, TaskStatus.TODO: 24.0})

    def test_should_keep_the_history_when_the_sprint_it_left_is_deleted(self) -> None:
        task = self.committed_and_started()
        source = task.sprint
        target = seed_sprint(
            self.project, number=2, status=SprintStatus.PLANNED, start=date(2026, 12, 1), end=date(2026, 12, 15)
        )
        TaskMove().move(actor=self.actor, tasks=[task], target=target)
        sprints = SprintService()
        sprints.archive_sprint(actor=self.actor, sprint=source)
        sprints.delete_sprint(actor=self.actor, sprint=source)
        sprints.start_sprint(actor=self.actor, sprint=target)
        task = Task.objects.get(pk=task.pk)
        TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.DONE, completion_note='Shipped')
        self.stamp(task, _at(8))
        Task.objects.filter(pk=task.pk).update(completed_at=_at(8))

        self.assertEqual(self.stays(_at(7), _at(30)), {TaskStatus.IN_PROGRESS: 48.0})
        flow = (
            ProjectDashboardService()
            .build(
                query=ProjectDashboardQuery(
                    project=self.project, date_from=date(2026, 11, 1), date_to=date(2026, 11, 10)
                ),
            )
            .flow
        )
        self.assertEqual(flow.cycle_time.median_hours, 48.0)
        self.assertEqual({p.bucket: p.tasks_started for p in flow.throughput}[date(2026, 11, 6)], 1)
