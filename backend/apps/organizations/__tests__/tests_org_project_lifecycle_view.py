"""Retiring a workspace project from the org modal.

The project routes apprentices use scope every queryset to the
caller's own memberships, so an org owner reading somebody else's
project would get a 404 before any permission ran. These are the same
three moves, reachable by whoever can manage the project.
"""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    ProjectStatus,
    SetupPath,
    Specialization,
)

from apps.organizations.enums import ManagerRole
from apps.organizations.__tests__.factories import make_academy, make_manager, make_user


class OrgProjectLifecycleTests(APITestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.owner = self.org.managers.first().user
        self.project = Project.objects.create(
            user=make_user(email='owner@x.io'),
            name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            organization=self.org,
        )
        self.base = (
            f'/api/organizations/{self.org.id}/projects/{self.project.id}'
        )
        self.client.force_authenticate(self.owner)

    def test_should_archive_a_project(self) -> None:
        response = self.client.post(f'{self.base}/archive/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], ProjectStatus.ARCHIVED)
        self.project.refresh_from_db()
        self.assertEqual(self.project.status, ProjectStatus.ARCHIVED)

    def test_should_take_an_archived_project_back(self) -> None:
        self.client.post(f'{self.base}/archive/')

        response = self.client.post(f'{self.base}/restore/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], ProjectStatus.ACTIVE)

    def test_should_say_nothing_changed_when_it_already_has(self) -> None:
        # Archiving twice is the same answer, not an error — the
        # button does not know what the last click did.
        self.client.post(f'{self.base}/archive/')

        response = self.client.post(f'{self.base}/archive/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], ProjectStatus.ARCHIVED)

    def test_should_delete_a_project(self) -> None:
        response = self.client.delete(f'{self.base}/')

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Project.objects.filter(pk=self.project.pk).exists())

    def test_should_refuse_somebody_who_cannot_manage_the_project(self) -> None:
        biller = make_user(email='money@x.io')
        make_manager(self.org, user=biller, role=ManagerRole.BILLING)
        self.client.force_authenticate(biller)

        for response in (
            self.client.post(f'{self.base}/archive/'),
            self.client.post(f'{self.base}/restore/'),
            self.client.delete(f'{self.base}/'),
        ):
            self.assertEqual(response.status_code, 403)
