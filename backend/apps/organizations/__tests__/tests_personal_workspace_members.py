"""A personal workspace is one person's own: nobody is invited to it or
to its projects, and the API says so to the client."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.projects.models import Archetype, Project, SetupPath, Specialization
from utils.capabilities import Capabilities

from apps.organizations.enums import OrganizationKind
from apps.organizations.services import OrganizationService
from apps.organizations.__tests__.factories import make_user


class PersonalWorkspaceMembersTests(APITestCase):
    def workspace(self, kind: str):
        owner = make_user(email=f'{kind}@forge.dev')
        org = OrganizationService().create_workspace(
            owner=owner, kind=kind, name=f'{kind} space', billing_email=f'{kind}@forge.dev',
        )
        project = Project.objects.create(
            user=owner, name='Atlas', organization=org,
            archetype=Archetype.STARTUP_SENIOR, specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        return owner, org, project

    def test_should_refuse_managing_members_of_a_personal_workspace(self) -> None:
        owner, org, project = self.workspace(OrganizationKind.PERSONAL)
        capabilities = Capabilities.for_user(owner)

        self.assertFalse(capabilities.allows('can_manage_members', organization=org))
        self.assertFalse(capabilities.allows('can_manage_team_projects', organization=org))
        self.assertFalse(capabilities.allows('can_manage_project_members', project=project))
        self.assertTrue(capabilities.allows('can_manage_project', project=project))

    def test_should_allow_managing_members_of_a_team_workspace(self) -> None:
        owner, org, project = self.workspace(OrganizationKind.TEAM)
        capabilities = Capabilities.for_user(owner)

        self.assertTrue(capabilities.allows('can_manage_members', organization=org))
        self.assertTrue(capabilities.allows('can_manage_project_members', project=project))

    def test_should_tell_the_client_a_personal_project_takes_no_members(self) -> None:
        owner, _, project = self.workspace(OrganizationKind.PERSONAL)
        self.client.force_authenticate(owner)

        body = self.client.get(f'/api/projects/{project.pk}/').json()
        refused = self.client.post(
            f'/api/projects/{project.pk}/members/', {'user_id': str(make_user(email='bo@forge.dev').pk)},
            format='json',
        )

        self.assertFalse(body['can_manage_members'])
        self.assertTrue(body['can_manage'])
        self.assertEqual(refused.status_code, 403)
