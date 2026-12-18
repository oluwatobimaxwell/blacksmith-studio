"""The project list, narrowed to one workspace's projects."""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_user, make_workspace
from apps.organizations.enums import OrganizationKind
from apps.sprints.services.__tests__._factories import seed_project, seed_user


class ProjectListWorkspaceTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.here = make_workspace(OrganizationKind.TEAM)
        self.elsewhere = make_workspace(OrganizationKind.TEAM, owner=make_user('other-owner@example.com'), name='Other')
        self.mine = seed_project(self.user, name='Here')
        self.mine.organization = self.here
        self.mine.save(update_fields=['organization'])
        other = seed_project(self.user, name='Elsewhere')
        other.organization = self.elsewhere
        other.save(update_fields=['organization'])

    def test_should_list_only_one_workspaces_projects_when_asked(self) -> None:
        response = self.client.get('/api/projects/', {'organization': str(self.here.pk)})

        self.assertEqual([project['name'] for project in response.data['results']], ['Here'])

    def test_should_list_every_project_without_a_workspace(self) -> None:
        response = self.client.get('/api/projects/')

        self.assertEqual(sorted(project['name'] for project in response.data['results']), ['Elsewhere', 'Here'])
