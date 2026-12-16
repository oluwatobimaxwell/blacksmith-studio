"""The plain chat's prompt beside a sprint plan's editor: how to set the sprint up, and the sprint as last saved."""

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
from apps.users.models import CustomUser

from studio.agent.prompts.writing.sprint_writing_prompt import SprintWritingPrompt


class SprintWritingPromptTests(TestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        tasks = TaskService()
        self.form = tasks.create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Sign-in form')
        self.session = tasks.create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Session')
        TaskDependency.objects.create(task=self.session, depends_on=self.form)

    def _prompt(self, user) -> str:
        return SprintWritingPrompt().build(user, self.sprint)

    def test_should_tell_a_manager_to_write_the_plan_part_by_part_with_the_saved_tasks_by_id(self) -> None:
        prompt = self._prompt(self.owner)

        self.assertIn('add_task', prompt)
        self.assertIn(f'1. [{self.form.pk}] todo, medium, generic: Sign-in form, unassigned', prompt)
        self.assertIn(f'2. [{self.session.pk}] todo, medium, generic: Session, unassigned (waits on {self.form.pk})', prompt)

    def test_should_not_offer_to_set_it_up_for_someone_who_cannot_manage_sprints(self) -> None:
        member = seed_user(email='ama@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)

        prompt = self._prompt(member)

        self.assertNotIn('add_task', prompt)
        self.assertIn('cannot change this project', prompt)

    def test_should_tell_her_only_this_turns_writing_reaches_the_page(self) -> None:
        prompt = self._prompt(self.owner)

        self.assertIn('Only the writing tools you call in this turn put anything on the page', prompt)

    def test_should_list_the_team_she_can_assign_tasks_to_by_id(self) -> None:
        member = CustomUser.objects.create_user(email='ama@example.com', password='x', first_name='Ama', last_name='Owusu')
        ProjectMembership.objects.create(project=self.project, user=member)

        prompt = self._prompt(self.owner)

        self.assertIn(f'Ama Owusu (id {member.pk})', prompt)

