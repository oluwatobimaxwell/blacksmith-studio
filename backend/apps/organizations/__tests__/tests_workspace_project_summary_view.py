"""The org's projects in numbers.

The dashboard used to fetch a hundred rows and count two of these
itself, which stops being true at the hundred and first project.
These are aggregates, so they are the organisation's own figures.
"""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)

from apps.organizations.enums import ManagerRole
from apps.organizations.__tests__.factories import make_academy, make_manager, make_user


def _project(org, *, name: str, updated=None) -> Project:
    project = Project.objects.create(
        user=make_user(email=f'{name}@x.io'.lower()),
        name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        organization=org,
    )
    if updated is not None:
        Project.objects.filter(pk=project.pk).update(updated_at=updated)
    return project


class WorkspaceProjectSummaryViewTests(APITestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.owner = self.org.managers.first().user
        self.url = f'/api/organizations/{self.org.id}/projects/summary/'

    def test_should_count_the_whole_estate_not_a_page_of_it(self) -> None:
        now = timezone.now()
        staffed = _project(self.org, name='Atlas', updated=now)
        ProjectMembership.objects.create(
            project=staffed, user=make_user(email='dev@x.io'),
        )
        _project(self.org, name='Ledger', updated=now - timedelta(days=30))
        _project(self.org, name='Portal', updated=now - timedelta(days=30))

        self.client.force_authenticate(self.owner)
        body = self.client.get(self.url).json()

        self.assertEqual(body['total'], 3)
        # Two are one person's, and only one has moved this week.
        self.assertEqual(body['solo'], 2)
        self.assertEqual(body['moving'], 1)

    def test_should_measure_movement_over_the_window_it_was_asked_for(
        self,
    ) -> None:
        now = timezone.now()
        _project(self.org, name='Atlas', updated=now - timedelta(days=12))

        self.client.force_authenticate(self.owner)
        week = self.client.get(self.url).json()
        month = self.client.get(self.url, {'days': 30}).json()

        self.assertEqual(week['moving'], 0)
        self.assertEqual(month['moving'], 1)

    def test_should_refuse_a_manager_who_cannot_manage_projects(self) -> None:
        biller = make_user(email='money@x.io')
        make_manager(self.org, user=biller, role=ManagerRole.BILLING)

        self.client.force_authenticate(biller)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)
