"""A workspace lives in one app, by its kind, and every address into it
is built on that app."""

from __future__ import annotations

import uuid
from types import SimpleNamespace

from django.test import SimpleTestCase, TestCase, override_settings

from apps.organizations.enums import OrganizationKind, WorkspaceApp
from apps.organizations.workspace import Workspace
from apps.organizations.__tests__.factories import make_academy

APP = 'https://app.example.dev'
TEAM = 'https://team.example.dev'
OTHER_KINDS = ('personal', 'school', 'hiring')


def _workspace(kind: str) -> Workspace:
    return Workspace(SimpleNamespace(pk='w1', name='Acme', kind=kind))


@override_settings(FRONTEND_URL=APP, TEAM_APP_URL=TEAM, INSTANCE_APPS='')
class WorkspaceAppTests(SimpleTestCase):
    def test_should_put_only_a_team_in_the_team_app(self) -> None:
        self.assertIs(OrganizationKind.TEAM.app, WorkspaceApp.TEAM)
        for kind in OTHER_KINDS:
            with self.subTest(kind=kind):
                self.assertIs(OrganizationKind(kind).app, WorkspaceApp.MAIN)

    def test_should_build_a_teams_addresses_on_the_team_app(self) -> None:
        workspace = _workspace('team')
        project = SimpleNamespace(id='p1')

        self.assertEqual(workspace.url(), f'{TEAM}/w1')
        self.assertEqual(workspace.project_url(project, 'sprints', 's1'), f'{TEAM}/w1/projects/p1/sprints/s1')
        self.assertEqual(workspace.billing_url(), f'{TEAM}/w1/org/settings/billing')
        self.assertEqual(workspace.enrollment_invite_url('tok'), f'{TEAM}/enrollments/invite/tok')
        self.assertEqual(workspace.manager_invite_url('tok'), f'{TEAM}/managers/invite/tok')

    def test_should_build_every_other_kinds_addresses_on_the_main_app(self) -> None:
        for kind in OTHER_KINDS:
            with self.subTest(kind=kind):
                workspace = _workspace(kind)

                self.assertEqual(workspace.url(), f'{APP}/w1')
                self.assertEqual(workspace.enrollment_invite_url('tok'), f'{APP}/enrollments/invite/tok')
                self.assertEqual(workspace.manager_invite_url('tok'), f'{APP}/managers/invite/tok')

    @override_settings(TEAM_APP_URL='')
    def test_should_fall_back_to_the_main_app_with_no_team_app(self) -> None:
        self.assertEqual(_workspace('team').url(), f'{APP}/w1')


@override_settings(FRONTEND_URL=APP, TEAM_APP_URL=TEAM, INSTANCE_APPS='')
class WorkspaceLoadingTests(TestCase):
    def test_should_load_the_workspace_by_id(self) -> None:
        team = make_academy(slug='team-ws', kind=OrganizationKind.TEAM)

        workspace = Workspace.for_id(str(team.pk))

        self.assertEqual(workspace.url(), f'{TEAM}/{team.pk}')

    def test_should_read_an_unknown_id_as_no_workspace(self) -> None:
        self.assertIsNone(Workspace.for_id(str(uuid.uuid4())))
        with self.assertNumQueries(0):
            self.assertIsNone(Workspace.for_id('not-an-id'))


@override_settings(FRONTEND_URL=APP, TEAM_APP_URL=TEAM, INSTANCE_APPS='')
class KnownWorkspaceTests(TestCase):
    def test_should_build_a_hiring_workspaces_jobs_without_a_read(self) -> None:
        with self.assertNumQueries(0):
            url = Workspace.known('w1', OrganizationKind.HIRING).jobs_url('j1', 'applicants')

        self.assertEqual(url, f'{APP}/w1/org/jobs/j1/applicants')
