"""A team workspace's owner and admins reach every project in it, without being put on each."""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_user
from apps.organizations.enums import OrganizationKind
from apps.organizations.services import OrganizationService, TeamRoles
from apps.sprints.models import Sprint, SprintStatus

from apps.projects.access import ProjectAccess
from apps.projects.models import Archetype, Project, SetupPath, Specialization


def _project(owner, organization, name='Payments') -> Project:
    return Project.objects.create(
        user=owner, organization=organization, name=name, archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )


class TeamManagersReachProjectsTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user('owner@forge.dev')
        self.dev = make_user('dev@forge.dev')
        self.team = OrganizationService().create_workspace(
            owner=self.owner, kind=OrganizationKind.TEAM, name='Forge', billing_email='pay@forge.dev',
        )
        self.project = _project(self.dev, self.team)

    def _given_role(self, email: str, role: str):
        user = make_user(email)
        TeamRoles().change(member=TeamRoles().enrol(self.team, user), role=role, actor=self.owner)
        return user

    def test_should_reach_a_project_they_are_not_on(self) -> None:
        self.assertIn(self.project, ProjectAccess.projects_for(self.owner))

    def test_should_let_an_admin_off_the_project_add_someone_to_it(self) -> None:
        admin = self._given_role('admin@forge.dev', 'admin')
        newcomer = make_user('new@forge.dev')
        TeamRoles().enrol(self.team, newcomer)
        client = APIClient()
        client.force_authenticate(admin)

        candidates = client.get(f'/api/projects/{self.project.pk}/members/candidates/')
        added = client.post(f'/api/projects/{self.project.pk}/members/', {'user_id': newcomer.pk}, format='json')

        self.assertEqual(candidates.status_code, 200)
        self.assertIn(newcomer.pk, [each['user_id'] for each in candidates.json()])
        self.assertEqual(added.status_code, 201, added.content)

    def test_should_keep_billing_off_projects_they_are_not_on(self) -> None:
        billing = self._given_role('books@forge.dev', 'billing')

        self.assertNotIn(self.project, ProjectAccess.projects_for(billing))

    def test_should_reach_its_sprints_once_each(self) -> None:
        sprint = Sprint.objects.create(
            project=self.project, number=1, code='S01', name='One', status=SprintStatus.ACTIVE,
            start_date='2026-12-01', end_date='2026-12-14',
        )

        self.assertEqual(list(Sprint.objects.filter(ProjectAccess.member_q(self.owner))), [sprint])

    def test_should_open_it_over_the_api(self) -> None:
        client = APIClient()
        client.force_authenticate(self.owner)

        self.assertEqual(client.get(f'/api/projects/{self.project.pk}/').status_code, 200)

    def test_should_not_reach_projects_of_a_workspace_they_do_not_own(self) -> None:
        other_owner = make_user('other@acme.dev')
        other = OrganizationService().create_workspace(
            owner=other_owner, kind=OrganizationKind.TEAM, name='Acme', billing_email='pay@acme.dev',
        )
        elsewhere = _project(other_owner, other, name='Ledger')

        self.assertNotIn(elsewhere, ProjectAccess.projects_for(self.owner))

    def test_should_keep_it_to_team_workspaces(self) -> None:
        school = OrganizationService().create_workspace(
            owner=self.owner, kind=OrganizationKind.SCHOOL, name='Lagos Code', billing_email='b@x.dev',
        )
        learners = _project(self.dev, school, name='Capstone')

        self.assertNotIn(learners, ProjectAccess.projects_for(self.owner))
