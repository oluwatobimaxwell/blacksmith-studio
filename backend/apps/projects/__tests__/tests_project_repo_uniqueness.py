"""One project per repo per workspace, answered before the database.

The constraint used to be per *person*, which is the wrong scope: the
same repo worked personally and again inside a cohort is two different
pieces of work with two different teams around it. And nothing checked
it before the INSERT, so a clash came back a 500 — which the create
wizard could only render as "something went wrong, try again", advice
that was never going to work however many times the reader took it.
"""

from __future__ import annotations

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from apps.billing.__tests__.factories import make_academy_subject
from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


@override_settings(BILLING_ENABLED=False)
class ProjectRepoUniquenessTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
            first_name='Tobi',
            archetype=Archetype.CRAFT_SENIOR,
            specialization=Specialization.FRONTEND,
        )
        self.client.force_authenticate(self.user)
        self.repo = 'oluwatobimaxwell/rbk'

    def _create(self, name='Rbk', repo=None, organization=None):
        body = {
            'name': name,
            'setup_path': SetupPath.EXISTING,
            'repo_full_name': repo if repo is not None else self.repo,
        }
        if organization is not None:
            body['organization'] = str(organization.pk)
        return self.client.post('/api/projects/', body, format='json')

    def test_should_refuse_a_repo_already_used_in_this_workspace(self) -> None:
        first = self._create()
        self.assertEqual(first.status_code, status.HTTP_201_CREATED, first.data)

        response = self._create(name='Rbk again')

        # A 400 the wizard can read out, not a 500 it has to guess at.
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('repo_full_name', response.data)
        self.assertEqual(Project.objects.count(), 1)

    def test_should_name_the_project_already_holding_the_repo(self) -> None:
        self._create(name='Agba Bookings')

        response = self._create(name='Rbk again')

        # Being told which project has it is the difference between a
        # dead end and somewhere to go.
        self.assertIn('Agba Bookings', str(response.data['repo_full_name']))

    def test_should_allow_the_same_repo_in_another_workspace(self) -> None:
        # The point of the rescope: running your own repo personally
        # and again inside a cohort is two pieces of work, with two
        # teams around them.
        self._create()
        # Through the real service: a workspace needs a subscription
        # and an owner row before anything can be created in it.
        cohort = make_academy_subject(owner=self.user).organization

        response = self._create(name='Rbk in cohort', organization=cohort)

        self.assertEqual(
            response.status_code, status.HTTP_201_CREATED, response.data,
        )
        self.assertEqual(Project.objects.count(), 2)

    def test_should_let_a_project_keep_its_own_repo_on_update(self) -> None:
        # The guard excludes the row being edited, or every PATCH that
        # happened to carry the repo would fail against itself.
        created = self._create()

        response = self.client.patch(
            f'/api/projects/{created.data["id"]}/',
            {'repo_full_name': self.repo},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_should_refuse_moving_a_project_onto_a_taken_repo(self) -> None:
        self._create(name='First')
        second = self._create(name='Second', repo='oluwatobimaxwell/other')
        self.assertEqual(
            second.status_code, status.HTTP_201_CREATED, second.data,
        )

        response = self.client.patch(
            f'/api/projects/{second.data["id"]}/',
            {'repo_full_name': self.repo},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
