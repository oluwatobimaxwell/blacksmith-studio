"""`DigestSectionService` — the unclaimed-work and overdue-sprint
sections the morning digest renders."""

from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase
from django.utils import timezone

from apps.sprints.models import TaskPriority, TaskStatus
from apps.sprints.services import DigestSectionService
from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user


class UnclaimedRowsTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.project = make_project(self.user)
        self.org = self.project.organization
        self.sprint = make_sprint(self.project)
        self.service = DigestSectionService()

    def test_should_return_only_unassigned_todo_tasks(self) -> None:
        make_task(
            self.sprint, title='Free to take', status=TaskStatus.TODO,
        )
        make_task(
            self.sprint, title='Taken by an agent', status=TaskStatus.TODO,
            assignee_agent_slug='maya',
        )
        make_task(
            self.sprint, title='Taken by a human', status=TaskStatus.TODO,
            assignee_user=self.user,
        )
        make_task(
            self.sprint, title='Already moving',
            status=TaskStatus.IN_PROGRESS,
        )

        rows = self.service.unclaimed_rows(organization=self.org)
        self.assertEqual([r['title'] for r in rows], ['Free to take'])

    def test_should_rank_high_priority_first(self) -> None:
        # `TaskPriority` is a text field — a plain `-priority` would
        # sort medium, low, high.
        make_task(
            self.sprint, title='Low one', status=TaskStatus.TODO,
            priority=TaskPriority.LOW,
        )
        make_task(
            self.sprint, title='High one', status=TaskStatus.TODO,
            priority=TaskPriority.HIGH,
        )
        make_task(
            self.sprint, title='Medium one', status=TaskStatus.TODO,
            priority=TaskPriority.MEDIUM,
        )

        rows = self.service.unclaimed_rows(organization=self.org)
        self.assertEqual(
            [r['title'] for r in rows],
            ['High one', 'Medium one', 'Low one'],
        )

    def test_should_cap_rows_but_count_the_whole_board(self) -> None:
        for index in range(8):
            make_task(
                self.sprint, title=f'Task {index}', status=TaskStatus.TODO,
            )

        rows = self.service.unclaimed_rows(organization=self.org)
        self.assertEqual(len(rows), DigestSectionService.MAX_UNCLAIMED_ROWS)
        self.assertEqual(self.service.unclaimed_total(organization=self.org), 8)

    def test_should_be_empty_when_everything_is_claimed(self) -> None:
        make_task(
            self.sprint, title='Taken', status=TaskStatus.TODO,
            assignee_agent_slug='maya',
        )
        self.assertEqual(self.service.unclaimed_rows(organization=self.org), [])


class OverdueRowsTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.project = make_project(self.user)
        self.org = self.project.organization
        self.sprint = make_sprint(self.project)
        self.service = DigestSectionService()

    def test_should_report_sprints_past_their_end_date(self) -> None:
        self.sprint.end_date = timezone.now().date() - timedelta(days=3)
        self.sprint.save(update_fields=['end_date'])
        make_task(self.sprint, status=TaskStatus.TODO)

        rows = self.service.overdue_rows(organization=self.org)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['days_over'], 3)
        self.assertEqual(rows[0]['open_count'], 1)
        self.assertEqual(rows[0]['sprint_code'], self.sprint.code)

    def test_should_ignore_sprints_still_within_their_window(self) -> None:
        self.sprint.end_date = date(2999, 1, 1)
        self.sprint.save(update_fields=['end_date'])
        self.assertEqual(self.service.overdue_rows(organization=self.org), [])
