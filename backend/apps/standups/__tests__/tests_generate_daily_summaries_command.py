"""`generate_daily_summaries` management command — the manual run of the
overnight pipeline writes summaries for a date."""

from __future__ import annotations

from datetime import date, datetime
from unittest import mock
from zoneinfo import ZoneInfo

from django.core.management import call_command
from django.test import TestCase

from apps.projects.models import ProjectStatus, SetupStatus
from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user

from apps.standups.models import DeveloperDailySummary
from apps.standups.services.summary import SummaryDraft
from apps.standups.__tests__.factories import complete_task_event

UTC = ZoneInfo('UTC')
_SUMMARIZE = (
    'apps.standups.services.summary.summarizer'
    '.DeveloperActivitySummarizer.summarize'
)


class GenerateDailySummariesCommandTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.project = make_project(self.owner)
        self.project.status = ProjectStatus.ACTIVE
        self.project.setup_status = SetupStatus.COMPLETE
        self.project.save(update_fields=['status', 'setup_status'])
        sprint = make_sprint(self.project)
        task = make_task(sprint, assignee_user=self.owner)
        complete_task_event(
            sprint=sprint, task=task, actor_user=self.owner,
            when=datetime(2026, 5, 10, 9, 0, tzinfo=UTC),
        )

    def test_should_write_summaries_for_the_given_date(self) -> None:
        with mock.patch(
            _SUMMARIZE,
            return_value=SummaryDraft(shipped='Shipped it', blocked='', next_up=''),
        ):
            call_command(
                'generate_daily_summaries',
                date='2026-05-10',
                project=str(self.project.id),
            )
        self.assertTrue(
            DeveloperDailySummary.objects.filter(
                project=self.project,
                user=self.owner,
                summary_date=date(2026, 5, 10),
            ).exists()
        )
