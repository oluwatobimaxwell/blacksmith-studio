"""A project in a team's workspace is never asked who its people train to be: it takes the strictest archetype, and
full stack unless a focus is given. Any other workspace's still takes the account's."""

from __future__ import annotations

from rest_framework import status
from rest_framework.test import APITestCase

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_academy
from apps.projects.models import (
    TEAM_ARCHETYPE,
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    SetupStatus,
    Specialization,
)
from apps.users.models import CustomUser

URL = '/api/projects/'


class TeamProjectIdentityTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='lead@example.com', password='hunter22', first_name='Ada')
        self.team = make_academy(owner=self.user, kind=OrganizationKind.TEAM)
        self.client.force_authenticate(self.user)

    def create(self, **body) -> Project:
        response = self.client.post(URL, {'name': 'Harbour', 'setup_path': SetupPath.NEW, **body}, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        return Project.objects.get(pk=response.data['id'])

    def test_should_take_the_strictest_archetype_and_full_stack_with_nothing_on_the_account(self) -> None:
        project = self.create(organization=str(self.team.id))
        self.assertEqual(project.archetype, TEAM_ARCHETYPE)
        self.assertEqual(project.specialization, Specialization.FULLSTACK)

    def test_should_be_set_up_as_it_is_made_with_no_em_to_meet(self) -> None:
        project = self.create(organization=str(self.team.id))
        self.assertEqual(project.setup_status, SetupStatus.COMPLETE)

    def test_should_keep_the_focus_it_was_given(self) -> None:
        project = self.create(organization=str(self.team.id), specialization=Specialization.FRONTEND)
        self.assertEqual(project.specialization, Specialization.FRONTEND)

    def test_should_ignore_an_archetype_sent_with_it(self) -> None:
        project = self.create(organization=str(self.team.id), archetype=Archetype.STARTUP_SENIOR)
        self.assertEqual(project.archetype, TEAM_ARCHETYPE)

    def test_should_keep_an_archetype_sent_for_a_project_outside_a_team(self) -> None:
        project = self.create(archetype=Archetype.STARTUP_SENIOR, specialization=Specialization.BACKEND)
        self.assertEqual(project.archetype, Archetype.STARTUP_SENIOR)


class TeamMemberJoinTests(APITestCase):
    """A member of a team's project gives their focus and is in: no EM, and the team archetype."""

    def setUp(self) -> None:
        owner = CustomUser.objects.create_user(email='own@example.com', password='hunter22', first_name='Own')
        self.team = make_academy(owner=owner, kind=OrganizationKind.TEAM)
        self.project = Project.objects.create(
            user=owner, organization=self.team, name='Payments', archetype=TEAM_ARCHETYPE,
            specialization=Specialization.BACKEND, setup_path=SetupPath.EXISTING, repo_full_name='own/payments',
            setup_status=SetupStatus.COMPLETE,
        )
        self.member = CustomUser.objects.create_user(email='bo@example.com', password='hunter22', first_name='Bo')
        ProjectMembership.objects.create(project=self.project, user=self.member)
        self.client.force_authenticate(self.member)
        self.url = f'/api/projects/{self.project.pk}/membership/setup/'

    def membership(self) -> ProjectMembership:
        return ProjectMembership.objects.get(project=self.project, user=self.member)

    def test_should_be_in_once_they_give_their_focus(self) -> None:
        response = self.client.post(self.url, {'specialization': Specialization.FRONTEND}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        membership = self.membership()
        self.assertTrue(membership.is_onboarded)
        self.assertEqual(membership.archetype, TEAM_ARCHETYPE)
        self.assertEqual(membership.specialization, Specialization.FRONTEND)

    def test_should_save_nothing_when_joining_cannot_finish(self) -> None:
        from unittest import mock

        from apps.projects.services import JoinRefused

        with mock.patch(
            'apps.projects.services.project_membership_service.ProjectMembershipService.join_directly',
            side_effect=JoinRefused('No plan for that focus.'),
        ):
            response = self.client.post(self.url, {'specialization': Specialization.FRONTEND}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        membership = self.membership()
        self.assertFalse(membership.is_onboarded)
        self.assertEqual(membership.specialization, '')

    def test_should_take_the_projects_focus_when_they_give_none(self) -> None:
        self.client.post(self.url, {}, format='json')

        self.assertEqual(self.membership().specialization, Specialization.BACKEND)

    def test_should_not_save_the_projects_focus_to_their_account_as_theirs(self) -> None:
        self.client.post(self.url, {}, format='json')

        self.member.refresh_from_db()
        self.assertEqual(self.member.specialization, '')

    def test_should_not_save_the_projects_focus_to_their_account_when_the_entrance_sends_it(self) -> None:
        self.client.post(self.url, {'specialization': Specialization.BACKEND}, format='json')

        self.member.refresh_from_db()
        self.assertEqual(self.member.specialization, '')

    def test_should_save_the_focus_they_name_to_a_blank_account(self) -> None:
        self.client.post(self.url, {'specialization': Specialization.FRONTEND}, format='json')

        self.member.refresh_from_db()
        self.assertEqual(self.member.specialization, Specialization.FRONTEND)

class ProjectWorkDefaultsTests(APITestCase):
    """A professional project starts with every way of working on; a learning one keeps them off."""

    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='lead@example.com', password='hunter22', first_name='Ada')
        self.team = make_academy(owner=self.user, kind=OrganizationKind.TEAM)
        self.client.force_authenticate(self.user)

    def create(self, **body) -> Project:
        response = self.client.post(
            URL,
            {'name': 'Harbour', 'setup_path': SetupPath.NEW, 'archetype': Archetype.CRAFT_SENIOR, 'specialization': Specialization.BACKEND, **body},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        return Project.objects.get(pk=response.data['id'])

    def test_should_turn_every_way_of_working_on_for_a_team_project(self) -> None:
        project = self.create(organization=str(self.team.id))
        self.assertTrue(project.ai_teammates_enabled)
        self.assertTrue(project.qa_enabled)
        self.assertTrue(project.design_review_enabled)

    def test_should_keep_a_switch_its_creator_set(self) -> None:
        project = self.create(organization=str(self.team.id), qa_enabled=False)
        self.assertFalse(project.qa_enabled)
        self.assertTrue(project.ai_teammates_enabled)

    def test_should_leave_a_learning_project_off(self) -> None:
        project = self.create()
        self.assertFalse(project.ai_teammates_enabled)
