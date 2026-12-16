"""Where a freshly created project starts in setup."""

from __future__ import annotations

from rest_framework import status
from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    SetupStep,
    Specialization,
)
from apps.users.models import CustomUser


class ProjectCreateSetupStepTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
            first_name='Tobi',
            archetype=Archetype.CRAFT_SENIOR,
            specialization=Specialization.BACKEND,
        )
        self.client.force_authenticate(self.user)

    def test_should_start_at_the_app_install_when_a_repo_is_sent(
        self,
    ) -> None:
        response = self.client.post(
            '/api/projects/',
            {
                'name': 'Harbour',
                'setup_path': SetupPath.EXISTING,
                'repo_full_name': 'tobi/harbour',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        project = Project.objects.get(pk=response.data['id'])
        self.assertEqual(project.setup_step, SetupStep.INSTALL_APP)

    def test_should_let_setup_advance_through_the_new_steps(self) -> None:
        create = self.client.post(
            '/api/projects/',
            {
                'name': 'Harbour',
                'setup_path': SetupPath.EXISTING,
                'repo_full_name': 'tobi/harbour',
            },
            format='json',
        )
        project_id = create.data['id']

        for step in (SetupStep.BUILD_SANDBOX, SetupStep.EM_CONVERSATION):
            response = self.client.patch(
                f'/api/projects/{project_id}/',
                {'setup_step': step},
                format='json',
            )
            self.assertEqual(response.status_code, status.HTTP_200_OK)
            self.assertEqual(response.data['setup_step'], step)

    def test_should_stay_at_connect_github_without_a_repo(self) -> None:
        # Nothing creates these any more, but the API still accepts a
        # repo-less create and such a project genuinely has not
        # answered anything yet.
        response = self.client.post(
            '/api/projects/',
            {'name': 'Harbour', 'setup_path': SetupPath.NEW},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        project = Project.objects.get(pk=response.data['id'])
        self.assertEqual(project.setup_step, SetupStep.CONNECT_GITHUB)
