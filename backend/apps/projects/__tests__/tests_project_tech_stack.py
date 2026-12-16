"""What a project says it is built with, before and after its checkout."""

from __future__ import annotations

from django.test import TestCase

from apps.projects.models import Project, ProjectCodebaseSnapshot, Specialization
from apps.projects.services.tech_stack import ProjectTechStack
from apps.scaffolds.models import ProjectScaffold
from apps.users.models import CustomUser


class ProjectTechStackTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='stack@example.com', password='x')
        self.project = Project.objects.create(
            user=self.user, name='Fleet', archetype='startup-senior',
            specialization=Specialization.FULLSTACK, setup_path='new',
        )

    def _keys(self) -> list[str]:
        project = Project.objects.get(pk=self.project.pk)
        return [tech['key'] for tech in ProjectTechStack.for_project(project)]

    def test_should_say_nothing_for_a_project_with_no_code_yet(self) -> None:
        self.assertEqual(self._keys(), [])

    def test_should_read_the_chosen_stack_before_the_checkout(self) -> None:
        ProjectScaffold.objects.create(
            project=self.project,
            project_type='fullstack', backend_framework='spring',
        )

        self.assertEqual(
            self._keys(),
            ['typescript', 'java', 'react', 'spring', 'postgres', 'vite', 'tanstack-query'],
        )

    def test_should_leave_the_frontend_out_of_a_backend_only_project(self) -> None:
        ProjectScaffold.objects.create(
            project=self.project,
            project_type='backend', backend_framework='fastapi',
        )

        self.assertEqual(self._keys(), ['python', 'fastapi', 'sqlalchemy'])

    def test_should_prefer_what_the_checkout_says(self) -> None:
        ProjectScaffold.objects.create(
            project=self.project,
            backend_framework='spring',
        )
        ProjectCodebaseSnapshot.objects.create(
            project=self.project,
            tech_stack=[{'key': 'go', 'name': 'Go', 'kind': 'language'}],
        )

        self.assertEqual(self._keys(), ['go'])

    def test_should_name_vue_for_a_vue_starter(self) -> None:
        ProjectScaffold.objects.create(
            project=self.project,
            project_type='frontend', frontend_framework='vue',
        )

        self.assertEqual(self._keys(), ['typescript', 'vue', 'vite', 'tanstack-query'])
