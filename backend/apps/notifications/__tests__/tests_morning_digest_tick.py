"""The morning digest goes out on weekdays only, by the org's own clock."""

from __future__ import annotations

from datetime import datetime
from unittest import mock
from zoneinfo import ZoneInfo

from django.test import TestCase, override_settings

from apps.organizations.models import Organization
from apps.sprints.__tests__.factories import make_user

from apps.notifications.tasks.morning_digest import morning_digest_tick

UTC = ZoneInfo('UTC')


@override_settings(STANDUPS_DELIVERY_HOUR=7)
class MorningDigestTickTests(TestCase):
    def setUp(self) -> None:
        Organization.objects.create(name='acme', slug='acme', created_by=make_user(), timezone='Europe/London')

    def tick_at(self, now: datetime) -> mock.Mock:
        with mock.patch('apps.notifications.tasks.morning_digest.timezone.now', return_value=now), \
                mock.patch('apps.notifications.tasks.morning_digest.deliver_org_morning_digest.delay') as delay:
            morning_digest_tick()
        return delay

    def test_should_send_on_a_weekday_morning(self) -> None:
        # Thursday 15 January 2026, 07:00 in London.
        delay = self.tick_at(datetime(2026, 1, 15, 7, 0, tzinfo=UTC))
        self.assertTrue(any(call.args[1] == '2026-01-14' for call in delay.call_args_list))

    def test_should_send_nothing_on_saturday_or_sunday(self) -> None:
        for day in (17, 18):
            delay = self.tick_at(datetime(2026, 1, day, 7, 0, tzinfo=UTC))
            self.assertFalse(delay.called, f'sent on 2026-01-{day}')
