"""A workspace at a glance: its projects counted by state and its
people counted once each."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.projects.models import Archetype, Project, ProjectStatus, SetupPath, Specialization

from apps.organizations.enums import EnrollmentStatus, OrganizationKind
from apps.organizations.models import Enrollment
from apps.organizations.services import OrganizationService
from apps.organizations.__tests__.factories import make_user


class WorkspaceSummaryTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@forge.dev')
        self.workspace = OrganizationService().create_workspace(
            owner=self.owner, kind=OrganizationKind.TEAM, name='Forge', billing_email='pay@forge.dev',
        )
        for name, status in (('A', ProjectStatus.ACTIVE), ('B', ProjectStatus.ACTIVE), ('C', ProjectStatus.ARCHIVED)):
            Project.objects.create(
                user=self.owner, name=name, organization=self.workspace, status=status,
                archetype=Archetype.STARTUP_SENIOR, specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
            )
        Enrollment.objects.create(organization=self.workspace, user=make_user(email='ada@forge.dev'), status=EnrollmentStatus.ACTIVE)
        # A team's owner is enrolled as a member too, made so with the workspace: still one person.

    def summary(self, user):
        self.client.force_authenticate(user)
        return self.client.get(f'/api/organizations/{self.workspace.pk}/summary/')

    def test_should_count_projects_by_state_and_people_once(self) -> None:
        body = self.summary(self.owner).json()

        self.assertEqual(body['projects'], {'active': 2, 'archived': 1})
        self.assertEqual(body['members'], 2)

    def test_should_refuse_someone_who_is_not_a_manager(self) -> None:
        self.assertEqual(self.summary(make_user(email='stranger@forge.dev')).status_code, 403)
