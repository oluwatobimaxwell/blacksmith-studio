"""A managed project: owned by a manager who never works on it (a work
trial's), worked by its members. The owner holds it; the work, the
calendar and the credit are the members'."""

from __future__ import annotations

from django.test import TestCase

from apps.users.models import CustomUser

from apps.projects.models import Archetype, Project, ProjectMembership, SetupPath, SetupStatus, Specialization
from apps.projects.services.project_managers import ProjectManagers
from apps.projects.services.project_next_step import NextStep, ProjectNextStep
from apps.projects.services.project_workers import ProjectWorkers


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(email=email, password='x', first_name=email.split('@')[0].title())


def _project(owner, *, is_managed: bool) -> Project:
    return Project.objects.create(
        user=owner, name='Clinic', is_managed=is_managed,
        archetype=Archetype.STARTUP_SENIOR, specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )


def _join(project, user) -> ProjectMembership:
    return ProjectMembership.objects.create(project=project, user=user)


class ManagedProjectTests(TestCase):
    def setUp(self) -> None:
        self.manager = _user('rae@forge.dev')
        self.applicant = _user('ada@forge.dev')
        self.project = _project(self.manager, is_managed=True)

    def test_should_give_the_owner_no_seat(self) -> None:
        self.assertFalse(ProjectMembership.objects.filter(project=self.project, user=self.manager).exists())

    def test_should_still_seat_the_owner_of_an_ordinary_project(self) -> None:
        project = _project(self.manager, is_managed=False)

        self.assertTrue(ProjectMembership.objects.active().filter(project=project, user=self.manager).exists())
        self.assertEqual(ProjectWorkers.primary(project), self.manager)

    def test_should_have_no_worker_until_someone_joins(self) -> None:
        self.assertIsNone(ProjectWorkers.primary(self.project))
        self.assertEqual(ProjectWorkers.primary_or_manager(self.project), self.manager)

    def test_should_count_the_members_as_its_workers(self) -> None:
        _join(self.project, self.applicant)

        self.assertEqual(ProjectWorkers.users(self.project), [self.applicant])
        self.assertEqual(ProjectWorkers.primary(self.project), self.applicant)
        self.assertFalse(ProjectWorkers.is_worker(self.project, self.manager))

    def test_should_show_the_owner_where_the_worker_is(self) -> None:
        _join(self.project, self.applicant)

        self.assertEqual(ProjectNextStep().for_user(self.project, self.manager), NextStep.FIRST_CONVERSATION)
        self.project.setup_status = SetupStatus.COMPLETE
        self.project.save(update_fields=['setup_status'])
        self.assertNotEqual(ProjectNextStep().for_user(self.project, self.manager), NextStep.FIRST_CONVERSATION)

    def test_should_send_unassigned_task_news_to_the_worker(self) -> None:
        from apps.notifications.handlers.tasks.helpers import task_owner
        from apps.sprints.models import Sprint, Task

        _join(self.project, self.applicant)
        from datetime import date

        sprint = Sprint.objects.create(
            project=self.project, number=1, name='One',
            start_date=date(2026, 10, 5), end_date=date(2026, 10, 9),
        )
        task = Task.objects.create(sprint=sprint, title='Book a slot')

        self.assertEqual(task_owner(task), self.applicant)


class ProjectManagersTests(TestCase):
    def test_should_name_the_holder_of_an_ordinary_project(self) -> None:
        owner = _user('kim@forge.dev')
        project = _project(owner, is_managed=False)

        self.assertEqual(ProjectManagers.users(project), [owner])
