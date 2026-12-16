"""A preview database held to its size: measured nightly, an email at the
limit, and no deploys until there is room."""

from __future__ import annotations

from unittest import mock

from django.core import mail
from django.test import TestCase, override_settings

from apps.previews.models import PreviewEnvironment
from apps.previews.services import PreviewDatabaseSizes, PreviewEligibility, PreviewMessages
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, config, seed_starter_project
from apps.previews.__tests__._fake_host import FakeHost

GIGABYTE = 1024 * 1024 * 1024


@override_settings(**PREVIEW_SETTINGS)
class PreviewDatabaseSizeTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(project=self.project, slug='shop')
        self.host = FakeHost()

    def measure(self, used: int) -> int:
        self.host.database_bytes = {self.environment.ref: used}
        filled = PreviewDatabaseSizes(self.host).check()
        self.environment.refresh_from_db()
        return filled

    def test_should_record_the_size_under_the_limit(self) -> None:
        self.assertEqual(self.measure(200 * 1024 * 1024), 0)

        self.assertEqual(self.environment.database_bytes, 200 * 1024 * 1024)
        self.assertIsNone(self.environment.database_full_at)

    def test_should_email_once_and_refuse_deploys_at_the_limit(self) -> None:
        self.assertEqual(self.measure(GIGABYTE), 1)
        self.assertEqual(self.measure(GIGABYTE), 0)

        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('preview database is full', mail.outbox[0].subject)
        with mock.patch('apps.previews.services.environments.preview_eligibility.RecipeResolver') as resolver:
            resolver.return_value.for_project.return_value = object()
            reason = PreviewEligibility(config(), resolver.return_value).reason(self.project)
        self.assertEqual(reason, PreviewMessages.DATABASE_FULL)

    def test_should_lift_the_refusal_once_there_is_room(self) -> None:
        self.measure(GIGABYTE)

        self.measure(10 * 1024 * 1024)

        self.assertIsNone(self.environment.database_full_at)
