"""A project's backlog: one per project, hidden among the sprints, its tasks worked and moved like any other."""

from __future__ import annotations

from datetime import date

from django.test import TestCase
from rest_framework.test import APIClient

from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.sprints.services.exceptions import SprintTransitionError
from apps.sprints.services.tasks.project_backlog import ProjectBacklog
from apps.sprints.services.sprint.sprint_service import SprintService
from apps.sprints.services.tasks.task_move import TaskMove
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint, seed_user


class ProjectBacklogTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.project = seed_project(self.user)
        self.sprint = seed_sprint(self.project, number=1, status=SprintStatus.ACTIVE)
        self.backlog = ProjectBacklog().for_project(self.project)

    def test_should_make_one_backlog_per_project(self) -> None:
        self.assertEqual(ProjectBacklog().for_project(self.project).pk, self.backlog.pk)
        self.assertEqual((self.backlog.name, self.backlog.code, self.backlog.number), ('Backlog', 'BACKLOG', 0))

    def test_should_take_another_code_when_a_sprint_has_BACKLOG(self) -> None:
        other = seed_project(self.user, name='Other')
        seed_sprint(other, number=1, code='BACKLOG')

        self.assertEqual(ProjectBacklog().for_project(other).code, 'BACKLOG2')

    def test_should_never_be_counted_among_the_sprints(self) -> None:
        self.assertEqual(list(Sprint.objects.filter(project=self.project)), [self.sprint])
        self.assertEqual(list(self.project.sprints.all()), [self.sprint])
        self.assertIn(self.backlog, Sprint.with_backlog.filter(project=self.project))

    def test_should_refuse_changing_it_like_a_sprint(self) -> None:
        service = SprintService()
        actor = actor_for(self.user)
        for change in (
            lambda: service.start_sprint(actor=actor, sprint=self.backlog),
            lambda: service.archive_sprint(actor=actor, sprint=self.backlog),
            lambda: service.delete_sprint(actor=actor, sprint=self.backlog),
            lambda: service.update_sprint(actor=actor, sprint=self.backlog, name='Later'),
        ):
            with self.assertRaises(SprintTransitionError):
                change()

    def test_should_let_its_tasks_be_created_and_worked(self) -> None:
        task = TaskService().create_task(actor=actor_for(self.user), sprint=self.backlog, title='Rate limits')

        self.assertEqual(task.code, 'BACKLOG-001')
        moved = TaskService().set_task_status(actor=actor_for(self.user), task=task, status=TaskStatus.IN_PROGRESS)
        self.assertEqual(moved.status, TaskStatus.IN_PROGRESS)

    def test_should_move_a_task_into_a_sprint_and_back(self) -> None:
        task = Task.objects.create(sprint=self.backlog, title='T', code='BACKLOG-001')

        TaskMove().move(actor=actor_for(self.user), tasks=[task], target=self.sprint)
        task.refresh_from_db()
        self.assertEqual(task.sprint_id, self.sprint.pk)
        TaskMove().move(actor=actor_for(self.user), tasks=[task], target=self.backlog)
        task.refresh_from_db()
        self.assertEqual((task.sprint_id, task.code), (self.backlog.pk, 'BACKLOG-001'))

    def test_should_answer_with_the_backlog_and_open_it_by_its_id(self) -> None:
        client = APIClient()
        client.force_authenticate(self.user)

        answer = client.get('/api/sprints/backlog/', {'project_id': str(self.project.pk)})
        listed = client.get('/api/sprints/', {'project_id': str(self.project.pk)})

        self.assertEqual(answer.status_code, 200, answer.content)
        self.assertEqual((answer.json()['id'], answer.json()['is_backlog']), (str(self.backlog.pk), True))
        self.assertEqual(client.get(f'/api/sprints/{self.backlog.pk}/').status_code, 200)
        self.assertNotIn(str(self.backlog.pk), [s['id'] for s in listed.json()['results']])

    def test_should_not_answer_someone_off_the_project(self) -> None:
        client = APIClient()
        client.force_authenticate(seed_user('stranger@example.com'))

        self.assertEqual(client.get('/api/sprints/backlog/', {'project_id': str(self.project.pk)}).status_code, 404)


class BacklogDatesTests(TestCase):
    def test_should_be_dated_the_day_it_is_made(self) -> None:
        backlog = ProjectBacklog().for_project(seed_project(seed_user()))

        self.assertEqual(backlog.start_date, date.today())
        self.assertEqual(backlog.status, SprintStatus.PLANNED)
