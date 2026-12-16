"""`UserSummaryService` — the account-wide rollup surfaced on
`user.summary`. The underlying stats service has its own suite."""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser
from apps.users.services import (
    UserStats,
    UserSummaryService,
)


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


class UserSummaryServiceTests(TestCase):
    def test_should_return_the_composed_stats(self) -> None:
        """The wrapper doesn't recompute — it delegates. Assert we
        get back the same dataclasses the underlying services return,
        with the counts wired straight through."""
        user = _seed_user()
        project = _seed_project(user)
        sprint = _seed_sprint(project, 'A', SprintStatus.COMPLETED)
        Task.objects.create(
            sprint=sprint, title='shipped', status=TaskStatus.DONE,
            assignee_user=user,
        )

        summary = UserSummaryService().build_for(user)

        self.assertIsInstance(summary.stats, UserStats)
        self.assertEqual(summary.stats.tasks_done, 1)
        self.assertEqual(summary.stats.sprints_completed, 1)

    def test_should_stay_within_the_expected_query_budget(self) -> None:
        """`build_for` is on the /me hot path — the composed sub-services
        must fit in a small, predictable query budget. Regressing this
        (e.g. re-introducing per-status COUNT queries in
        `UserStatsService`) fires the alarm here before it hits prod."""
        user = _seed_user()
        project = _seed_project(user)
        sprint = _seed_sprint(project, 'A', SprintStatus.COMPLETED)
        Task.objects.create(
            sprint=sprint, title='shipped', status=TaskStatus.DONE,
            assignee_user=user,
        )
        # Projects, task-agg, sprint-agg, sprints_shipped. If this drops, tighten it.
        with self.assertNumQueries(4):
            UserSummaryService().build_for(user)
