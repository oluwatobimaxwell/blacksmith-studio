"""Signing old agent-written tasks by the agent that wrote them."""

from __future__ import annotations

from django.test import TestCase

from apps.sprints.models import SprintEventAction, Task
from apps.sprints.services.audit import record_event
from apps.sprints.services.tasks.task_author_backfill import TaskAuthorBackfill
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint, seed_user


class TaskAuthorBackfillTests(TestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.sprint = seed_sprint(seed_project(self.owner))

    def _task(self, code: str, agent_slug: str = '') -> Task:
        return Task.objects.create(
            sprint=self.sprint, code=code, title=code, created_by_user=self.owner, created_by_agent_slug=agent_slug,
        )

    def _planned(self, *tasks: Task, agent_slug: str = 'adaeze') -> None:
        record_event(
            sprint=self.sprint, action=SprintEventAction.TASKS_CREATED,
            actor=actor_for(self.owner, agent_slug=agent_slug),
            payload={'count': len(tasks), 'tasks': [{'id': str(t.pk)} for t in tasks]},
        )

    def test_should_sign_a_task_by_the_agent_that_planned_it(self) -> None:
        task = self._task('AAA-001')
        self._planned(task)

        self.assertEqual(TaskAuthorBackfill().run(), 1)

        task.refresh_from_db()
        self.assertEqual(task.created_by_agent_slug, 'adaeze')

    def test_should_leave_a_task_a_person_wrote(self) -> None:
        task = self._task('AAA-001')
        self._planned(task, agent_slug='')

        TaskAuthorBackfill().run()

        task.refresh_from_db()
        self.assertEqual(task.created_by_agent_slug, '')

    def test_should_do_nothing_the_second_time(self) -> None:
        self._planned(self._task('AAA-001'))
        TaskAuthorBackfill().run()

        self.assertEqual(TaskAuthorBackfill().run(), 0)

    def test_should_not_resign_a_task_that_already_has_an_agent(self) -> None:
        task = self._task('AAA-001', agent_slug='lars')
        self._planned(task)

        TaskAuthorBackfill().run()

        task.refresh_from_db()
        self.assertEqual(task.created_by_agent_slug, 'lars')
