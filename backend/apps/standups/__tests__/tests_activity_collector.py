"""`ActivityCollector` — per-developer bucketing of ingested activity
inside a UTC window."""

from __future__ import annotations

from datetime import date, datetime
from zoneinfo import ZoneInfo

from django.test import TestCase

from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user
from apps.sprints.models import TaskStatus

from apps.standups.services import ActivityCollector
from apps.standups.__tests__.factories import (
    channel_message,
    complete_task_event,
    merged_pr,
    status_change_event,
    task_comment,
)

UTC = ZoneInfo('UTC')


class ActivityCollectorTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.project = make_project(self.owner)
        self.sprint = make_sprint(self.project)
        self.day = date(2026, 5, 10)
        self.start = datetime(2026, 5, 10, 0, 0, tzinfo=UTC)
        self.end = datetime(2026, 5, 11, 0, 0, tzinfo=UTC)

    def _collect(self):
        return ActivityCollector().collect(
            project=self.project, start=self.start, end=self.end,
        )

    def test_should_attribute_completed_task_to_the_actor(self) -> None:
        task = make_task(
            self.sprint, status=TaskStatus.DONE, assignee_user=self.owner,
        )
        complete_task_event(
            sprint=self.sprint, task=task, actor_user=self.owner,
            when=datetime(2026, 5, 10, 9, 0, tzinfo=UTC),
        )
        [activity] = self._collect()
        self.assertEqual(len(activity.tasks_completed), 1)
        self.assertEqual(activity.source_stats()['tasks_completed'], 1)

    def test_should_attribute_merged_pr_via_linked_task_assignee(self) -> None:
        task = make_task(self.sprint, assignee_user=self.owner)
        merged_pr(
            project=self.project, task=task, number=7,
            opened=datetime(2026, 5, 10, 8, 0, tzinfo=UTC),
            merged=datetime(2026, 5, 10, 15, 0, tzinfo=UTC),
        )
        [activity] = self._collect()
        self.assertEqual(activity.source_stats()['prs_merged'], 1)
        self.assertEqual(activity.source_stats()['prs_opened'], 1)

    def test_should_capture_task_comment_content_as_engagement(self) -> None:
        task = make_task(self.sprint, assignee_user=self.owner)
        task_comment(
            task=task, author=self.owner,
            when=datetime(2026, 5, 10, 10, 0, tzinfo=UTC),
        )
        [activity] = self._collect()
        self.assertEqual(len(activity.task_comment_texts), 1)
        self.assertFalse(activity.is_empty)

    def test_should_capture_channel_message_content_as_engagement(self) -> None:
        channel_message(
            project=self.project, sender=self.owner,
            when=datetime(2026, 5, 10, 10, 0, tzinfo=UTC),
            text='We should cache the report query in Redis.',
        )
        [activity] = self._collect()
        self.assertIn('Redis', activity.channel_message_texts[0])
        self.assertFalse(activity.is_empty)

    def test_should_report_in_flight_tasks_with_age_and_stall(self) -> None:
        task = make_task(
            self.sprint, status=TaskStatus.IN_PROGRESS, assignee_user=self.owner,
        )
        # Entered in_progress on 2026-05-07; window end is 2026-05-11 → 4d.
        status_change_event(
            sprint=self.sprint, task=task, actor_user=self.owner,
            to_status=TaskStatus.IN_PROGRESS,
            when=datetime(2026, 5, 7, 0, 0, tzinfo=UTC),
        )
        [activity] = self._collect()
        self.assertEqual(len(activity.in_flight), 1)
        self.assertEqual(activity.in_flight[0].days_in_status, 4)
        self.assertTrue(activity.in_flight[0].is_stalled)
        self.assertFalse(activity.is_empty)

    def test_should_ignore_activity_outside_the_window(self) -> None:
        # A `todo` task so nothing is in flight — isolate the window check.
        task = make_task(
            self.sprint, status=TaskStatus.TODO, assignee_user=self.owner,
        )
        merged_pr(
            project=self.project, task=task, number=8,
            opened=datetime(2026, 5, 9, 8, 0, tzinfo=UTC),
            merged=datetime(2026, 5, 9, 15, 0, tzinfo=UTC),
        )
        [activity] = self._collect()
        self.assertTrue(activity.is_empty)
