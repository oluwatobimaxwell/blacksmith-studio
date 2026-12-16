from __future__ import annotations

from datetime import date

from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser


class UserStatsViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='x', first_name='T',
        )
        self.client.force_authenticate(user=self.user)
        self.project = Project.objects.create(
            user=self.user, name='HMS',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        sprint = Sprint.objects.create(
            project=self.project, number=1, code='HSEC',
            name='S1', status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 14),
        )
        # Assign the task to the caller — after the multi-user rollout,
        # `UserStatsService` scopes every task/sprint count to
        # `assignee_user`, so an unassigned row wouldn't feed any
        # user's dashboard/certificate.
        Task.objects.create(
            sprint=sprint, title='Done', status=TaskStatus.DONE,
            github_branch='feat/x',
            github_pr_url='https://github.com/octo/repo/pull/1',
            assignee_user=self.user,
        )

    def test_returns_aggregate_stats_envelope(self) -> None:
        r = self.client.get('/api/auth/me/stats/')
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['projects_count'], 1)
        self.assertEqual(r.data['sprints_active'], 1)
        self.assertEqual(r.data['tasks_done'], 1)
        self.assertEqual(r.data['prs_opened'], 1)
        self.assertEqual(r.data['branches_created'], 1)

    def test_requires_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        r = self.client.get('/api/auth/me/stats/')
        self.assertEqual(r.status_code, 401)

    def test_scopes_stats_to_the_project_id_query_param(self) -> None:
        """The certificate page passes `?project_id=<current>` so the
        "Shipped on this project" receipts reflect that project
        only, not the caller's cross-project totals."""
        other = Project.objects.create(
            user=self.user, name='Other',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        other_sprint = Sprint.objects.create(
            project=other, number=1, code='OTHR',
            name='S1', status=SprintStatus.COMPLETED,
            start_date=date(2026, 6, 1), end_date=date(2026, 6, 14),
        )
        Task.objects.create(
            sprint=other_sprint, title='Other done',
            status=TaskStatus.DONE,
            github_branch='feat/other',
            github_pr_url='https://github.com/octo/repo/pull/9',
            assignee_user=self.user,
        )

        # No scope: both projects roll up.
        r = self.client.get('/api/auth/me/stats/')
        self.assertEqual(r.data['tasks_done'], 2)
        self.assertEqual(r.data['projects_count'], 2)

        # Scoped to the setUp project: only its counts.
        r = self.client.get(
            f'/api/auth/me/stats/?project_id={self.project.id}',
        )
        self.assertEqual(r.data['tasks_done'], 1)
        self.assertEqual(r.data['prs_opened'], 1)
        self.assertEqual(r.data['projects_count'], 1)

    def test_rejects_scope_to_a_project_the_caller_cannot_reach(
        self,
    ) -> None:
        stranger = CustomUser.objects.create_user(
            email='stranger@example.com', password='x', first_name='S',
        )
        stranger_project = Project.objects.create(
            user=stranger, name='Locked',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        r = self.client.get(
            f'/api/auth/me/stats/?project_id={stranger_project.id}',
        )
        self.assertEqual(r.status_code, 403)
