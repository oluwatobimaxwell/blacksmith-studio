"""Who a person is in the workspace a project lives in."""

from __future__ import annotations

from django.test import TestCase

from apps.projects.models import Project

from apps.organizations.enums import ManagerRole, OrganizationKind, WorkspaceRole
from apps.organizations.services import WorkspaceStandingService
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_manager, make_user


class WorkspaceStandingServiceTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.person = make_user(email='ada@example.com', first_name='Ada')

    def _project(self, organization) -> Project:
        return Project.objects.create(user=self.owner, organization=organization, name='Lendkit', setup_path='new')

    def _standing(self, organization):
        return WorkspaceStandingService().for_project(user=self.person, project=self._project(organization))

    def test_should_call_a_personal_workspace_their_own(self) -> None:
        project = Project.objects.create(user=self.person, name='Lendkit', setup_path='new')

        standing = WorkspaceStandingService().for_project(user=self.person, project=project)

        self.assertEqual((standing.kind, standing.role), (OrganizationKind.PERSONAL, WorkspaceRole.OWN))

    def test_should_name_a_manager_with_their_role(self) -> None:
        school = make_academy(owner=self.owner)
        make_manager(school, user=self.person, role=ManagerRole.INSTRUCTOR)

        standing = self._standing(school)

        self.assertEqual((standing.role, standing.manager_role), (WorkspaceRole.MANAGER, ManagerRole.INSTRUCTOR))

    def test_should_call_a_team_engineer_a_member(self) -> None:
        team = make_academy(owner=self.owner, kind=OrganizationKind.TEAM)
        make_enrollment(team, user=self.person)

        standing = self._standing(team)

        self.assertEqual(standing.role, WorkspaceRole.MEMBER)

    def test_should_call_someone_in_a_school_a_student(self) -> None:
        school = make_academy(owner=self.owner)
        make_enrollment(school, user=self.person)

        standing = self._standing(school)

        self.assertEqual(standing.role, WorkspaceRole.STUDENT)
