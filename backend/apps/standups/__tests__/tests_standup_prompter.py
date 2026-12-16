"""The EM's daily async standup in #standups."""

from __future__ import annotations

from datetime import date, datetime, timezone
from unittest import mock

from django.test import TestCase

from apps.ai.models import Conversation, ConversationKind
from apps.ai.services.default_channels import seed_default_channels
from apps.sprints.models import SprintStatus
from apps.sprints.services.__tests__._factories import seed_project, seed_sprint, seed_user

from apps.standups.services import StandupPrompter

#: A Wednesday inside the sprint, at 09:00 UTC.
MORNING = datetime(2026, 9, 30, 9, 0, tzinfo=timezone.utc)


class StandupPrompterTests(TestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.owner.timezone = 'UTC'
        self.owner.save(update_fields=['timezone'])
        self.project = seed_project(self.owner)
        seed_default_channels(project=self.project, user=self.owner)
        self.sprint = seed_sprint(
            self.project, status=SprintStatus.ACTIVE, start=date(2026, 9, 21), end=date(2026, 10, 5),
        )
        self.channel = Conversation.objects.get(project=self.project, kind=ConversationKind.CHANNEL, title='standups')

    def test_should_ask_the_standup_in_the_morning_of_a_working_day(self) -> None:
        self.assertEqual(StandupPrompter().run(MORNING), 1)

        message = self.channel.messages.get()
        self.assertIn('what are you picking up today', message.content_blocks[0]['text'])

    def test_should_ask_once_a_day(self) -> None:
        # The clock at that morning too, so the first ask is stamped on the
        # day the second one looks in.
        with mock.patch('django.utils.timezone.now', return_value=MORNING):
            StandupPrompter().run(MORNING)
            StandupPrompter().run(MORNING)

        self.assertEqual(self.channel.messages.count(), 1)

    def test_should_not_ask_outside_the_morning_hour(self) -> None:
        self.assertEqual(StandupPrompter().run(MORNING.replace(hour=14)), 0)

    def test_should_not_ask_at_the_weekend(self) -> None:
        self.assertEqual(StandupPrompter().run(datetime(2026, 10, 3, 9, 0, tzinfo=timezone.utc)), 0)

    def test_should_not_ask_for_a_sprint_that_is_not_running(self) -> None:
        self.sprint.status = SprintStatus.PLANNED
        self.sprint.save(update_fields=['status'])

        self.assertEqual(StandupPrompter().run(MORNING), 0)
