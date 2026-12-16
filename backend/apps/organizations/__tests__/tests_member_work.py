"""The Members page: each member with the task they are on and what they finished and merged this week, searched by
name; and one member's work, project by project."""

from __future__ import annotations

from datetime import date, timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.github.models import PullRequest, ReviewRound
from apps.projects.models import Project, ProjectMembership, SetupPath, SetupStatus
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus

from apps.organizations.enums import EnrollmentStatus, OrganizationKind
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_user


class MemberWorkTests(APITestCase):
    def setUp(self) -> None:
        self.team = make_academy(name='Forge', slug='forge')
        self.team.kind = OrganizationKind.TEAM
        self.team.save(update_fields=['kind'])
        self.owner = self.team.managers.first().user
        self.client.force_authenticate(self.owner)
        self.list_url = f'/api/organizations/{self.team.pk}/members/work/'
        self.project = Project.objects.create(
            user=self.owner, organization=self.team, name='Payments', setup_path=SetupPath.NEW, setup_status=SetupStatus.COMPLETE,
        )
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, name='First', status=SprintStatus.ACTIVE,
            start_date=date.today() - timedelta(days=3), end_date=date.today() + timedelta(days=4),
        )

    def member(self, email: str, first_name: str):
        user = make_user(email=email, first_name=first_name)
        enrollment = make_enrollment(self.team, user=user)
        ProjectMembership.objects.create(project=self.project, user=user)
        return user, enrollment

    def task(self, who, title: str, status: str, **extra) -> Task:
        return Task.objects.create(sprint=self.sprint, title=title, status=status, assignee_user=who, **extra)

    def test_should_show_each_member_on_their_task_with_their_week(self) -> None:
        ada, _ = self.member('ada@forge.dev', 'Ada')
        self.task(ada, 'Waiting on review', TaskStatus.IN_REVIEW)
        self.task(ada, 'Checkout form', TaskStatus.IN_PROGRESS, code='PAY-12')
        done = self.task(ada, 'Shipped', TaskStatus.DONE, completed_at=timezone.now() - timedelta(days=1))
        self.task(ada, 'Long ago', TaskStatus.DONE, completed_at=timezone.now() - timedelta(days=30))
        PullRequest.objects.create(project=self.project, task=done, pr_number=7, status='merged', merged_at=timezone.now())

        [row] = self.client.get(self.list_url).json()['results']

        self.assertEqual((row['current_task']['code'], row['current_task']['title']), ('PAY-12', 'Checkout form'))
        self.assertEqual(row['current_task']['project_name'], 'Payments')
        self.assertEqual((row['tasks_done'], row['prs_merged']), (1, 1))

    def test_should_find_members_by_name(self) -> None:
        self.member('ada@forge.dev', 'Ada')
        self.member('ben@forge.dev', 'Ben')

        names = [row['name'] for row in self.client.get(self.list_url, {'search': 'ben'}).json()['results']]

        self.assertEqual(names, ['Ben'])

    def test_should_leave_spend_and_levels_off_the_row(self) -> None:
        self.member('ada@forge.dev', 'Ada')

        [row] = self.client.get(self.list_url).json()['results']

        self.assertFalse({'calls', 'credits', 'level'} & set(row))
        self.assertEqual(row['projects'], [{'id': str(self.project.pk), 'name': 'Payments', 'discipline': ''}])

    def test_should_show_a_member_without_a_task_on_as_on_nothing(self) -> None:
        self.member('ada@forge.dev', 'Ada')

        [row] = self.client.get(self.list_url).json()['results']

        self.assertIsNone(row['current_task'])
        self.assertEqual((row['tasks_done'], row['prs_merged']), (0, 0))

    def test_should_refuse_someone_who_cannot_manage_members(self) -> None:
        ada, _ = self.member('ada@forge.dev', 'Ada')
        self.client.force_authenticate(ada)

        self.assertEqual(self.client.get(self.list_url).status_code, 403)
