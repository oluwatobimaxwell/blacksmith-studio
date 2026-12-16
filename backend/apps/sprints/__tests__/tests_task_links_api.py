"""A task as the board and its page read it: the tasks it waits on, the ones that wait on it, and its kind of work."""

from __future__ import annotations

from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APITestCase

from apps.sprints.models import SprintStatus, TaskDependency, TaskDomain
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint, seed_user
from apps.sprints.services.tasks.task_service import TaskService


class TaskLinksApiTests(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        self.client.force_authenticate(user=self.owner)
        tasks = TaskService()
        self.form = tasks.create_task(
            actor=actor_for(self.owner), sprint=self.sprint, title='Sign-in form', domain=TaskDomain.FRONTEND,
        )
        self.session = tasks.create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Session')
        TaskDependency.objects.create(task=self.session, depends_on=self.form)

    def _task(self, task) -> dict:
        return self.client.get(f'/api/tasks/{task.pk}/').json()

    def test_should_show_what_a_task_waits_on_and_what_waits_on_it(self) -> None:
        form, session = self._task(self.form), self._task(self.session)

        self.assertEqual([link['title'] for link in session['waits_on']], ['Sign-in form'])
        self.assertEqual([link['title'] for link in form['needed_by']], ['Session'])
        self.assertEqual(set(session['waits_on'][0]), {'id', 'code', 'title', 'status'})
        self.assertEqual((form['waits_on'], session['needed_by']), ([], []))

    def test_should_show_the_kind_of_work(self) -> None:
        self.assertEqual(self._task(self.form)['domain'], 'frontend')

    def test_should_read_the_links_of_a_whole_board_in_a_fixed_number_of_queries(self) -> None:
        def board_queries() -> int:
            with CaptureQueriesContext(connection) as captured:
                self.client.get('/api/tasks/', {'sprint': str(self.sprint.pk)})
            return len(captured)

        before = board_queries()
        tasks = TaskService()
        for title in ('Logout', 'Reset password', 'Remember me'):
            task = tasks.create_task(actor=actor_for(self.owner), sprint=self.sprint, title=title)
            TaskDependency.objects.create(task=task, depends_on=self.form)

        self.assertEqual(board_queries(), before)
