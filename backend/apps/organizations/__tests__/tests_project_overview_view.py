"""One project, answered in numbers.

Three things worth holding: the breakdowns name every status,
including the ones nothing is in, so a chart does not change shape
when the last ticket leaves a lane; "open" means neither done nor
cancelled, because counting only `done` as finished reads a dropped
ticket as still owed; and the running sprint comes back whole,
because it is the only one anybody can still change the outcome of.
"""

from __future__ import annotations

from datetime import date, timedelta

from django.utils import timezone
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
from apps.standups.models import DeveloperDailySummary

from apps.organizations.enums import ManagerRole
from apps.organizations.__tests__.factories import make_academy, make_manager, make_user


class ProjectOverviewViewTests(APITestCase):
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
            f'/projects/{self.project.id}/overview/'
        )
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, code='ATL', name='First',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 1, 1), end_date=date(2026, 1, 15),
        )

    def _task(self, *, status: str, completed_at=None, assignee=None) -> Task:
        task = Task.objects.create(
            sprint=self.sprint, title=f'A {status} task', status=status,
            assignee_user=assignee,
        )
        if completed_at is not None:
            Task.objects.filter(pk=task.pk).update(completed_at=completed_at)
        return task

    def test_should_count_the_updates_in_the_window(self) -> None:
        today = timezone.now().date()
        for offset in (1, 2, 20):
            DeveloperDailySummary.objects.create(
                organization=self.org, project=self.project,
                user=self.project.user, summary_date=today - timedelta(days=offset), shipped='Some work',
            )

        self.client.force_authenticate(self.owner)
        team = self.client.get(self.url).json()['team']

        # The twenty-day-old update is outside the window.
        self.assertEqual(team['updates'], 2)
        self.assertIsNotNone(team['last_update_at'])

    def test_should_break_the_board_down_by_every_status(self) -> None:
        self._task(status=TaskStatus.TODO)
        self._task(status=TaskStatus.IN_PROGRESS)
        self._task(status=TaskStatus.DONE, completed_at=timezone.now())
        self._task(status=TaskStatus.CANCELLED)

        self.client.force_authenticate(self.owner)
        tasks = self.client.get(self.url).json()['tasks']

        self.assertEqual(tasks['total'], 4)
        # Neither done nor cancelled: a dropped ticket is not owed.
        self.assertEqual(tasks['open'], 2)
        self.assertEqual(tasks['done'], 1)
        self.assertEqual(tasks['completed'], 1)
        self.assertEqual(tasks['unassigned_open'], 2)

    def test_should_name_the_lanes_nothing_is_in(self) -> None:
        self._task(status=TaskStatus.TODO)

        self.client.force_authenticate(self.owner)
        rows = self.client.get(self.url).json()['tasks']['by_status']

        counts = {row['status']: row['tasks'] for row in rows}
        self.assertEqual(counts[TaskStatus.TODO], 1)
        self.assertEqual(counts[TaskStatus.BLOCKED], 0)
        self.assertEqual(len(rows), len(TaskStatus.choices))
        self.assertEqual(counts.get('in_review'), 0)

    def test_should_leave_an_old_completion_out_of_the_window(self) -> None:
        self._task(
            status=TaskStatus.DONE,
            completed_at=timezone.now() - timedelta(days=30),
        )

        self.client.force_authenticate(self.owner)
        tasks = self.client.get(self.url).json()['tasks']

        self.assertEqual(tasks['done'], 1)
        self.assertEqual(tasks['completed'], 0)

    def test_should_return_the_running_sprint_with_its_board(self) -> None:
        self._task(status=TaskStatus.DONE, completed_at=timezone.now())
        self._task(status=TaskStatus.TODO)
        Sprint.objects.create(
            project=self.project, number=2, code='ATL2', name='Done one',
            status=SprintStatus.COMPLETED,
            start_date=date(2025, 12, 1), end_date=date(2025, 12, 15),
        )

        self.client.force_authenticate(self.owner)
        sprints = self.client.get(self.url).json()['sprints']

        self.assertEqual(sprints['total'], 2)
        self.assertEqual(sprints['current']['number'], 1)
        self.assertEqual(sprints['current']['tasks'], 2)
        self.assertEqual(sprints['current']['tasks_done'], 1)
        self.assertEqual(sprints['current']['tasks_open'], 1)
        counts = {row['status']: row['sprints'] for row in sprints['by_status']}
        self.assertEqual(counts['active'], 1)
        self.assertEqual(counts['completed'], 1)
        self.assertEqual(counts['planned'], 0)

    def test_should_say_nothing_is_running_when_nothing_is(self) -> None:
        Sprint.objects.filter(pk=self.sprint.pk).update(
            status=SprintStatus.COMPLETED,
        )

        self.client.force_authenticate(self.owner)
        sprints = self.client.get(self.url).json()['sprints']

        self.assertIsNone(sprints['current'])

    def test_should_cap_the_window_a_caller_can_ask_for(self) -> None:
        self.client.force_authenticate(self.owner)

        for asked in ('9999', 'not-a-number', '0'):
            response = self.client.get(self.url, {'days': asked})
            self.assertEqual(response.status_code, 200, asked)

    def test_should_refuse_somebody_who_cannot_manage_the_project(self) -> None:
        biller = make_user(email='money@x.io')
        make_manager(self.org, user=biller, role=ManagerRole.BILLING)

        self.client.force_authenticate(biller)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)

    def test_should_refuse_a_project_from_another_organisation(self) -> None:
        other = make_academy(
            owner=make_user(email='elsewhere@x.io'),
            name='Elsewhere',
            slug='elsewhere',
            billing_email='billing@elsewhere.example',
        )
        url = (
            f'/api/organizations/{other.id}'
            f'/projects/{self.project.id}/overview/'
        )

        self.client.force_authenticate(other.managers.first().user)
        response = self.client.get(url)

        # The permission answers first, and refusing rather than
        # 404ing means the URL never says whether the project exists.
        # The org scoping behind it is for the caller who manages both
        # organisations and mixes up the ids.
        self.assertEqual(response.status_code, 403)
