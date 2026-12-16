"""The admin's read of a project's sprints.

Each row carries its own board, counted in the same query — a list
that made the reader count its own tasks would be a list that is
wrong by a page. Newest first, because a sprint list answers "what
has this project been doing".

Opening one adds the brief, which a page of rows has no use for.
"""

from __future__ import annotations

from datetime import date, timedelta

from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, Task
from apps.sprints.models.sprint import SprintStatus
from apps.sprints.models.task import TaskStatus

from apps.organizations.enums import ManagerRole
from apps.organizations.__tests__.factories import make_academy, make_manager, make_user


class ProjectSprintListViewTests(APITestCase):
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
        self.url = (
            f'/api/organizations/{self.org.id}'
            f'/projects/{self.project.id}/sprints/'
        )

    def _sprint(self, *, number: int, status: str, start: date) -> Sprint:
        return Sprint.objects.create(
            project=self.project, number=number, code=f'ATL{number}',
            name=f'Sprint {number}', status=status,
            start_date=start, end_date=start + timedelta(days=14),
        )

    def test_should_list_the_sprints_newest_first(self) -> None:
        self._sprint(number=1, status=SprintStatus.COMPLETED, start=date(2026, 1, 1))
        self._sprint(number=2, status=SprintStatus.ACTIVE, start=date(2026, 2, 1))

        self.client.force_authenticate(self.owner)
        body = self.client.get(self.url).json()

        self.assertEqual(body['count'], 2)
        self.assertEqual([row['number'] for row in body['results']], [2, 1])

    def test_should_carry_each_sprint_board_with_its_row(self) -> None:
        sprint = self._sprint(
            number=1, status=SprintStatus.ACTIVE, start=date(2026, 1, 1),
        )
        Task.objects.create(sprint=sprint, title='Shipped', status=TaskStatus.DONE)
        Task.objects.create(sprint=sprint, title='Owed', status=TaskStatus.TODO)
        Task.objects.create(
            sprint=sprint, title='Dropped', status=TaskStatus.CANCELLED,
        )

        self.client.force_authenticate(self.owner)
        row = self.client.get(self.url).json()['results'][0]

        self.assertEqual(row['tasks'], 3)
        self.assertEqual(row['tasks_done'], 1)
        # Neither done nor cancelled: a dropped ticket is not owed.
        self.assertEqual(row['tasks_open'], 1)

    def test_should_page_like_everything_else(self) -> None:
        for number in range(1, 4):
            self._sprint(
                number=number, status=SprintStatus.COMPLETED,
                start=date(2026, 1, number),
            )

        self.client.force_authenticate(self.owner)
        body = self.client.get(self.url, {'page_size': 2}).json()

        self.assertEqual(len(body['results']), 2)
        self.assertEqual(body['count'], 3)

    def test_should_refuse_somebody_who_cannot_manage_the_project(self) -> None:
        biller = make_user(email='money@x.io')
        make_manager(self.org, user=biller, role=ManagerRole.BILLING)

        self.client.force_authenticate(biller)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)


class ProjectSprintDetailViewTests(APITestCase):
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
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, code='ATL', name='First',
            goal='Ship the checkout', brief='## What we are building\n\nThe step.',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 1, 1), end_date=date(2026, 1, 15),
        )
        self.url = (
            f'/api/organizations/{self.org.id}'
            f'/projects/{self.project.id}/sprints/{self.sprint.id}/'
        )

    def test_should_carry_the_brief_and_the_board(self) -> None:
        Task.objects.create(
            sprint=self.sprint, title='Shipped', status=TaskStatus.DONE,
        )
        Task.objects.create(
            sprint=self.sprint, title='Owed', status=TaskStatus.TODO,
        )

        self.client.force_authenticate(self.owner)
        body = self.client.get(self.url).json()

        self.assertIn('What we are building', body['brief'])
        self.assertEqual(body['goal'], 'Ship the checkout')
        self.assertEqual((body['tasks'], body['tasks_done']), (2, 1))

    def test_should_not_reach_a_sprint_on_another_project(self) -> None:
        elsewhere = Project.objects.create(
            user=make_user(email='other@x.io'),
            name='Ledger',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            organization=self.org,
        )
        url = (
            f'/api/organizations/{self.org.id}'
            f'/projects/{elsewhere.id}/sprints/{self.sprint.id}/'
        )

        self.client.force_authenticate(self.owner)
        response = self.client.get(url)

        self.assertEqual(response.status_code, 404)

    def test_should_refuse_somebody_who_cannot_manage_the_project(self) -> None:
        biller = make_user(email='money@x.io')
        make_manager(self.org, user=biller, role=ManagerRole.BILLING)

        self.client.force_authenticate(biller)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)


class ProjectSprintLifecycleTests(APITestCase):
    """Putting a sprint down, taking it back, and dropping it.

    The apprentice-facing sprint routes scope every queryset to the
    caller's own memberships, so an org owner reading somebody else's
    project would get a 404 before any permission ran. These are the
    same three moves, reachable by whoever can manage the project.
    """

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
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, code='ATL', name='First',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 1, 1), end_date=date(2026, 1, 15),
        )
        self.base = (
            f'/api/organizations/{self.org.id}'
            f'/projects/{self.project.id}/sprints/{self.sprint.id}'
        )
        self.client.force_authenticate(self.owner)

    def test_should_archive_a_sprint(self) -> None:
        response = self.client.post(f'{self.base}/archive/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], SprintStatus.ARCHIVED)
        self.sprint.refresh_from_db()
        self.assertEqual(self.sprint.status, SprintStatus.ARCHIVED)

    def test_should_take_an_archived_sprint_back(self) -> None:
        self.client.post(f'{self.base}/archive/')

        response = self.client.post(f'{self.base}/reopen/')

        self.assertEqual(response.status_code, 200)
        # It never started, so it goes back to planned rather than live.
        self.assertEqual(response.json()['status'], SprintStatus.PLANNED)

    def test_should_refuse_reopening_one_that_is_not_archived(self) -> None:
        response = self.client.post(f'{self.base}/reopen/')

        self.assertEqual(response.status_code, 400)

    def test_should_delete_an_archived_sprint(self) -> None:
        self.client.post(f'{self.base}/archive/')

        response = self.client.delete(f'{self.base}/')

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Sprint.objects.filter(pk=self.sprint.pk).exists())

    def test_should_refuse_deleting_a_live_sprint(self) -> None:
        # Live and finished sprints are archived first, so the trail
        # survives the decision to drop them.
        Sprint.objects.filter(pk=self.sprint.pk).update(
            status=SprintStatus.ACTIVE,
        )

        response = self.client.delete(f'{self.base}/')

        self.assertEqual(response.status_code, 400)
        self.assertTrue(Sprint.objects.filter(pk=self.sprint.pk).exists())

    def test_should_refuse_somebody_who_cannot_manage_the_project(self) -> None:
        biller = make_user(email='money@x.io')
        make_manager(self.org, user=biller, role=ManagerRole.BILLING)
        self.client.force_authenticate(biller)

        for response in (
            self.client.post(f'{self.base}/archive/'),
            self.client.post(f'{self.base}/reopen/'),
            self.client.delete(f'{self.base}/'),
        ):
            self.assertEqual(response.status_code, 403)
