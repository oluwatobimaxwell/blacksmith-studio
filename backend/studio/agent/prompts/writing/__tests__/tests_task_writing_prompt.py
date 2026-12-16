"""The plain chat's prompt beside a task's editor: how to write a task, and the task and its sprint as last saved."""

from __future__ import annotations

from django.test import TestCase

from apps.projects.models import ProjectMembership
from apps.sprints.models import SprintStatus, TaskDependency
from apps.sprints.services.__tests__._factories import (
    actor_for,
    seed_project,
    seed_sprint,
    seed_user,
)
from apps.sprints.services.tasks.task_service import TaskService

from studio.agent.prompts.writing.task_writing_prompt import TaskWritingPrompt


class TaskWritingPromptTests(TestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        tasks = TaskService()
        self.form = tasks.create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Sign-in form')
        self.session = tasks.create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Session')
        TaskDependency.objects.create(task=self.session, depends_on=self.form)

    def _prompt(self, user, task=None) -> str:
        return TaskWritingPrompt().build(user, self.sprint, task)

    def test_should_write_a_new_task_part_by_part_from_the_others_on_the_sprint(self) -> None:
        prompt = self._prompt(self.owner)

        self.assertIn('update_task', prompt)
        self.assertIn('This is a new task, not saved yet.', prompt)
        self.assertIn(f'[{self.session.pk}] {self.session.code}, todo, generic: Session', prompt)

    def test_should_show_the_task_as_last_saved_without_it_among_the_others(self) -> None:
        prompt = self._prompt(self.owner, self.session)

        self.assertIn(f'waits on {self.form.pk}', prompt)
        self.assertNotIn(f'[{self.session.pk}] {self.session.code}, todo', prompt)

    def test_should_not_write_for_someone_who_cannot_manage_sprints(self) -> None:
        member = seed_user(email='ama@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)

        prompt = self._prompt(member)

        self.assertIn('do not write in it', prompt)
        self.assertNotIn('WRITING IT', prompt)
