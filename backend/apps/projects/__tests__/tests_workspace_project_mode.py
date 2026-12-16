"""A workplace's projects are the job: a team's or a hiring workspace's
project is professional whatever it was created as."""

from __future__ import annotations

from django.test import TestCase

from apps.organizations.__tests__.factories import make_academy, make_user
from apps.organizations.enums import OrganizationKind

from apps.projects.models import Project, ProjectMode
from apps.projects.services import WorkspaceProjectMode


def _project(owner, organization, name='Lendkit') -> Project:
    return Project.objects.create(
        user=owner, organization=organization, name=name, setup_path='new',
        mode=ProjectMode.APPRENTICESHIP,
    )


class WorkspaceProjectModeTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()

    def test_should_make_a_team_project_professional(self) -> None:
        team = make_academy(owner=self.owner, kind=OrganizationKind.TEAM)

        self.assertEqual(_project(self.owner, team).mode, ProjectMode.PROFESSIONAL)

    def test_should_make_a_hiring_project_professional(self) -> None:
        hiring = make_academy(owner=self.owner, kind=OrganizationKind.HIRING)

        self.assertEqual(_project(self.owner, hiring).mode, ProjectMode.PROFESSIONAL)

    def test_should_keep_the_chosen_mode_in_a_school(self) -> None:
        school = make_academy(owner=self.owner)

        self.assertEqual(_project(self.owner, school).mode, ProjectMode.APPRENTICESHIP)

    def test_should_move_every_project_when_a_school_becomes_a_team(self) -> None:
        school = make_academy(owner=self.owner)
        project = _project(self.owner, school)
        school.kind = OrganizationKind.TEAM
        school.save(update_fields=['kind'])

        WorkspaceProjectMode().align(school)

        project.refresh_from_db()
        self.assertEqual(project.mode, ProjectMode.PROFESSIONAL)
