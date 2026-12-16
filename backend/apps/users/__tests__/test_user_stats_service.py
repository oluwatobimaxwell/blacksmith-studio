"""Aggregates surfaced on the dashboard + the growth certificate.

Every task/sprint count is per-user (`assignee_user`) — a shared
project has many rows in each teammate's project scope, but only the
ones assigned to them count toward their own certificate/dashboard.
"""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser
from apps.users.services import UserStatsService


def _seed_user(email: str = 'apprentice@example.com') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='Tobi',
    )


def _seed_project(user: CustomUser, name: str = 'HMS') -> Project:
    return Project.objects.create(
        user=user, name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


def _seed_sprint(project: Project, code: str, status: str) -> Sprint:
    number = Sprint.objects.filter(project=project).count() + 1
    return Sprint.objects.create(
        project=project, number=number, code=code, name=f'Sprint {code}',
        status=status,
        start_date=date(2026, 5, 1), end_date=date(2026, 5, 14),
    )


class UserStatsServiceTests(TestCase):
    def test_returns_zero_for_a_brand_new_user(self) -> None:
        user = _seed_user()
        stats = UserStatsService().get_stats_for(user)
        self.assertEqual(stats.projects_count, 0)
        self.assertEqual(stats.sprints_planned, 0)
        self.assertEqual(stats.sprints_active, 0)
        self.assertEqual(stats.sprints_completed, 0)
        self.assertEqual(stats.tasks_in_progress, 0)
        self.assertEqual(stats.tasks_done, 0)
        self.assertEqual(stats.prs_opened, 0)
        self.assertEqual(stats.branches_created, 0)

    def test_counts_projects_for_the_user_only(self) -> None:
        user = _seed_user()
        other = _seed_user(email='other@example.com')
        _seed_project(user, 'A')
        _seed_project(user, 'B')
        _seed_project(other, 'Theirs')

        stats = UserStatsService().get_stats_for(user)
        self.assertEqual(stats.projects_count, 2)

    def test_buckets_sprints_by_status_using_assigned_tasks(self) -> None:
        """Sprints count for a user when they have at least one task
        assigned in them — "sprints I was part of". Sprint status
        picks the bucket; completion tightens further (needs a
        shipped task from the user)."""
        user = _seed_user()
        project = _seed_project(user)
        planned = _seed_sprint(project, 'A', SprintStatus.PLANNED)
        active = _seed_sprint(project, 'B', SprintStatus.ACTIVE)
        completed_shipped = _seed_sprint(project, 'C', SprintStatus.COMPLETED)
        completed_no_ship = _seed_sprint(project, 'D', SprintStatus.COMPLETED)
        _seed_sprint(project, 'E', SprintStatus.ARCHIVED)

        # User is in the first three via task assignment. Completion
        # bucket also requires them to have shipped work; the fourth
        # completed sprint has one of their tasks but it's still TODO.
        Task.objects.create(
            sprint=planned, title='p', assignee_user=user,
        )
        Task.objects.create(
            sprint=active, title='a', assignee_user=user,
        )
        Task.objects.create(
            sprint=completed_shipped, title='cs',
            status=TaskStatus.DONE, assignee_user=user,
        )
        Task.objects.create(
            sprint=completed_no_ship, title='cn',
            status=TaskStatus.TODO, assignee_user=user,
        )

        stats = UserStatsService().get_stats_for(user)
        self.assertEqual(stats.sprints_planned, 1)
        self.assertEqual(stats.sprints_active, 1)
        # Only the sprint where the user shipped counts on the
        # certificate — you don't get to claim a sprint you didn't
        # ship in even if you were on the team.
        self.assertEqual(stats.sprints_completed, 1)

    def test_counts_tasks_by_status_and_github_metadata(self) -> None:
        user = _seed_user()
        project = _seed_project(user)
        sprint = _seed_sprint(project, 'A', SprintStatus.ACTIVE)
        Task.objects.create(
            sprint=sprint, title='In progress', status=TaskStatus.IN_PROGRESS,
            github_branch='feat/x',
            github_pr_url='https://github.com/octo/repo/pull/1',
            assignee_user=user,
        )
        Task.objects.create(
            sprint=sprint, title='Done with PR', status=TaskStatus.DONE,
            github_branch='feat/y',
            github_pr_url='https://github.com/octo/repo/pull/2',
            assignee_user=user,
        )
        Task.objects.create(
            sprint=sprint, title='Done no PR', status=TaskStatus.DONE,
            github_branch='feat/z',
            assignee_user=user,
        )
        Task.objects.create(
            sprint=sprint, title='Todo', status=TaskStatus.TODO,
            assignee_user=user,
        )

        stats = UserStatsService().get_stats_for(user)
        self.assertEqual(stats.tasks_in_progress, 1)
        self.assertEqual(stats.tasks_done, 2)
        self.assertEqual(stats.prs_opened, 2)
        self.assertEqual(stats.branches_created, 3)

    def test_excludes_other_users_data(self) -> None:
        user = _seed_user()
        other = _seed_user(email='other@example.com')
        other_project = _seed_project(other, 'Theirs')
        other_sprint = _seed_sprint(other_project, 'X', SprintStatus.ACTIVE)
        Task.objects.create(
            sprint=other_sprint, title='Their task',
            status=TaskStatus.IN_PROGRESS,
            github_branch='feat/their',
            github_pr_url='https://github.com/them/repo/pull/1',
            assignee_user=other,
        )

        stats = UserStatsService().get_stats_for(user)
        self.assertEqual(stats.projects_count, 0)
        self.assertEqual(stats.sprints_active, 0)
        self.assertEqual(stats.tasks_in_progress, 0)
        self.assertEqual(stats.prs_opened, 0)
        self.assertEqual(stats.branches_created, 0)

    def test_shared_project_scopes_stats_to_the_calling_users_own_work(
        self,
    ) -> None:
        """The multi-user regression: before this fix, a task assigned
        to teammate A counted on teammate B's certificate because both
        were members of the same project. Every task, PR, branch, and
        sprint-completion count now filters on `assignee_user`, so
        each teammate sees only their own receipts."""
        owner = _seed_user(email='owner@example.com')
        teammate = _seed_user(email='teammate@example.com')
        project = _seed_project(owner)
        ProjectMembership.objects.create(project=project, user=teammate)
        sprint = _seed_sprint(project, 'A', SprintStatus.COMPLETED)

        # Owner shipped one task with a PR; teammate shipped two, both
        # with PRs and branches. Owner also has an unassigned task in
        # the sprint (belongs to nobody's certificate).
        Task.objects.create(
            sprint=sprint, title="Owner's ship",
            status=TaskStatus.DONE, assignee_user=owner,
            github_branch='feat/owner',
            github_pr_url='https://github.com/octo/repo/pull/1',
        )
        Task.objects.create(
            sprint=sprint, title="Teammate's ship 1",
            status=TaskStatus.DONE, assignee_user=teammate,
            github_branch='feat/tm-1',
            github_pr_url='https://github.com/octo/repo/pull/2',
        )
        Task.objects.create(
            sprint=sprint, title="Teammate's ship 2",
            status=TaskStatus.DONE, assignee_user=teammate,
            github_branch='feat/tm-2',
            github_pr_url='https://github.com/octo/repo/pull/3',
        )
        Task.objects.create(
            sprint=sprint, title='Unassigned',
            status=TaskStatus.DONE,
        )

        owner_stats = UserStatsService().get_stats_for(owner)
        teammate_stats = UserStatsService().get_stats_for(teammate)

        # Owner: 1 done task, 1 PR, 1 branch, 1 shipped sprint.
        self.assertEqual(owner_stats.tasks_done, 1)
        self.assertEqual(owner_stats.prs_opened, 1)
        self.assertEqual(owner_stats.branches_created, 1)
        self.assertEqual(owner_stats.sprints_completed, 1)

        # Teammate: 2 done tasks, 2 PRs, 2 branches, 1 shipped sprint.
        self.assertEqual(teammate_stats.tasks_done, 2)
        self.assertEqual(teammate_stats.prs_opened, 2)
        self.assertEqual(teammate_stats.branches_created, 2)
        self.assertEqual(teammate_stats.sprints_completed, 1)

    def test_teammate_with_no_shipped_tasks_reads_zero(self) -> None:
        """A user who has never shipped anything on a shared project
        must see zeros — no bleed from the owner's numbers. Locks in
        the ticket's "no user ever sees another user's counts mixed
        into their view" acceptance criterion."""
        owner = _seed_user(email='owner@example.com')
        newcomer = _seed_user(email='newcomer@example.com')
        project = _seed_project(owner)
        ProjectMembership.objects.create(project=project, user=newcomer)
        sprint = _seed_sprint(project, 'A', SprintStatus.COMPLETED)
        Task.objects.create(
            sprint=sprint, title="Owner's work",
            status=TaskStatus.DONE, assignee_user=owner,
            github_branch='feat/owner',
            github_pr_url='https://github.com/octo/repo/pull/1',
        )

        stats = UserStatsService().get_stats_for(newcomer)

        # Newcomer sees the project (they're a member), but every
        # activity count for them is zero.
        self.assertEqual(stats.projects_count, 1)
        self.assertEqual(stats.tasks_done, 0)
        self.assertEqual(stats.prs_opened, 0)
        self.assertEqual(stats.branches_created, 0)
        self.assertEqual(stats.sprints_completed, 0)
        self.assertEqual(stats.sprints_active, 0)

    def test_earning_a_new_certificate_stat_increments_immediately(
        self,
    ) -> None:
        """Ticket acceptance: 'A user who has earned a new certificate
        and navigates back to the certificate page sees the stat
        update to reflect it.' — no cache to invalidate; the service
        counts rows on each call."""
        user = _seed_user()
        project = _seed_project(user)
        sprint = _seed_sprint(project, 'A', SprintStatus.COMPLETED)

        before = UserStatsService().get_stats_for(user)
        self.assertEqual(before.tasks_done, 0)

        Task.objects.create(
            sprint=sprint, title='Fresh ship',
            status=TaskStatus.DONE, assignee_user=user,
            github_branch='feat/fresh',
            github_pr_url='https://github.com/octo/repo/pull/9',
        )

        after = UserStatsService().get_stats_for(user)
        self.assertEqual(after.tasks_done, 1)
        self.assertEqual(after.prs_opened, 1)
        self.assertEqual(after.sprints_completed, 1)


class ProjectScopeTests(TestCase):
    """The certificate is rendered per-project ("Shipped on this
    project"), so callers pass `project=` to narrow the counts to a
    single project. Cross-project totals stay available for the
    dashboard by leaving `project=None`.
    """

    def setUp(self) -> None:
        self.user = _seed_user()
        self.project_a = _seed_project(self.user, 'A')
        self.project_b = _seed_project(self.user, 'B')

        sprint_a = _seed_sprint(self.project_a, 'A', SprintStatus.COMPLETED)
        sprint_b = _seed_sprint(self.project_b, 'B', SprintStatus.COMPLETED)

        # Two shipped tasks on A, one on B.
        Task.objects.create(
            sprint=sprint_a, title='A-1', status=TaskStatus.DONE,
            assignee_user=self.user,
            github_branch='feat/a1',
            github_pr_url='https://github.com/octo/a/pull/1',
        )
        Task.objects.create(
            sprint=sprint_a, title='A-2', status=TaskStatus.DONE,
            assignee_user=self.user,
            github_branch='feat/a2',
            github_pr_url='https://github.com/octo/a/pull/2',
        )
        Task.objects.create(
            sprint=sprint_b, title='B-1', status=TaskStatus.DONE,
            assignee_user=self.user,
            github_branch='feat/b1',
            github_pr_url='https://github.com/octo/b/pull/1',
        )

    def test_should_narrow_to_the_scoped_project(self) -> None:
        stats = UserStatsService().get_stats_for(
            self.user, project=self.project_a,
        )
        self.assertEqual(stats.tasks_done, 2)
        self.assertEqual(stats.prs_opened, 2)
        self.assertEqual(stats.branches_created, 2)
        self.assertEqual(stats.sprints_completed, 1)
        # A scoped view always answers "1 project" — the one being
        # viewed — instead of the caller's total project membership.
        self.assertEqual(stats.projects_count, 1)

    def test_should_aggregate_across_projects_when_scope_is_none(
        self,
    ) -> None:
        stats = UserStatsService().get_stats_for(self.user)
        self.assertEqual(stats.tasks_done, 3)
        self.assertEqual(stats.prs_opened, 3)
        self.assertEqual(stats.branches_created, 3)
        self.assertEqual(stats.sprints_completed, 2)
        self.assertEqual(stats.projects_count, 2)

    def test_scope_excludes_activity_from_other_projects(self) -> None:
        """The other project's shipped work must not leak into the
        scoped view. This is the specific bug the certificate page
        was hitting — labelled "Shipped on this project" but rendered
        the cross-project total."""
        stats = UserStatsService().get_stats_for(
            self.user, project=self.project_b,
        )
        self.assertEqual(stats.tasks_done, 1)
        self.assertEqual(stats.prs_opened, 1)
        self.assertEqual(stats.sprints_completed, 1)
