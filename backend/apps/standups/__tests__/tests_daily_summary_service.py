"""`DailySummaryService` — orchestration: skip empties, persist a
summary, stay idempotent on re-run."""

from __future__ import annotations

from datetime import date, datetime
from zoneinfo import ZoneInfo

from django.test import TestCase

from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user

from apps.standups.models import DeveloperDailySummary
from apps.standups.services import DailySummaryService
from apps.standups.services.summary import SummaryDraft
from apps.standups.__tests__.factories import complete_task_event

UTC = ZoneInfo('UTC')


class _StubSummarizer:
    model_id = 'stub-model'
    agent_slug = 'adaeze'

    def __init__(self, draft: SummaryDraft | None) -> None:
        self._draft = draft
        self.calls = 0

    def summarize(self, activity) -> SummaryDraft | None:
        self.calls += 1
        return self._draft


class DailySummaryServiceTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.project = make_project(self.owner)
        self.sprint = make_sprint(self.project)
        self.day = date(2026, 5, 10)

    def _with_completed_task(self) -> None:
        task = make_task(self.sprint, assignee_user=self.owner)
        complete_task_event(
            sprint=self.sprint, task=task, actor_user=self.owner,
            when=datetime(2026, 5, 10, 9, 0, tzinfo=UTC),
        )

    def test_should_persist_a_summary_for_a_developer_with_activity(self) -> None:
        self._with_completed_task()
        service = DailySummaryService(
            summarizer=_StubSummarizer(
                SummaryDraft(shipped='Shipped auth', blocked='', next_up='Tests'),
            ),
        )
        written = service.summarize_project_day(
            project=self.project, summary_date=self.day,
        )
        self.assertEqual(written, 1)
        row = DeveloperDailySummary.objects.get(user=self.owner, project=self.project)
        self.assertEqual(row.shipped, 'Shipped auth')
        self.assertEqual(row.source_stats['tasks_completed'], 1)
        self.assertEqual(row.generated_by_model, 'stub-model')

    def test_should_snapshot_developer_level_from_membership(self) -> None:
        """`developer_level` is the member's own current level (moved
        by Result stamps), not the project's immutable calibration
        reference."""
        from apps.projects.models import ProjectMembership

        self._with_completed_task()
        membership = ProjectMembership.objects.active().get(
            project=self.project, user=self.owner,
        )
        membership.level = 3
        membership.save(update_fields=['level'])
        # Owner's project.level stays at whatever calibration set it
        # — we want to see 3 (the membership) on the snapshot, not
        # whatever project.level happens to be.
        self.project.level = 1
        self.project.save(update_fields=['level'])

        service = DailySummaryService(
            summarizer=_StubSummarizer(
                SummaryDraft(shipped='x', blocked='', next_up=''),
            ),
        )
        service.summarize_project_day(
            project=self.project, summary_date=self.day,
        )
        row = DeveloperDailySummary.objects.get(
            user=self.owner, project=self.project,
        )
        self.assertEqual(row.developer_level, 3)

    def test_should_skip_developer_with_no_activity(self) -> None:
        stub = _StubSummarizer(SummaryDraft(shipped='x', blocked='', next_up=''))
        service = DailySummaryService(summarizer=stub)
        written = service.summarize_project_day(
            project=self.project, summary_date=self.day,
        )
        self.assertEqual(written, 0)
        self.assertEqual(stub.calls, 0)
        self.assertFalse(DeveloperDailySummary.objects.exists())

    def test_should_be_idempotent_on_rerun(self) -> None:
        self._with_completed_task()
        service = DailySummaryService(
            summarizer=_StubSummarizer(
                SummaryDraft(shipped='v2', blocked='', next_up=''),
            ),
        )
        service.summarize_project_day(project=self.project, summary_date=self.day)
        service.summarize_project_day(project=self.project, summary_date=self.day)
        self.assertEqual(DeveloperDailySummary.objects.count(), 1)
