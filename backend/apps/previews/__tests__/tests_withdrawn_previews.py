"""Previews a workspace may no longer have: its trial ended without a
plan, or its payment is long overdue."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Subscription
from apps.billing.signals import workspace_expired

from apps.previews.enums import PreviewState
from apps.previews.models import PreviewEnvironment
from apps.previews.services import PreviewLifecycle, PreviewOverview, PreviewSync, WithdrawnPreviews
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, config, seed_starter_project
from apps.previews.__tests__._fake_host import FakeHost


@override_settings(**PREVIEW_SETTINGS, BILLING_ENABLED=True, BILLING_MODE='plan')
class ExpiredWorkspacePreviewTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(
            project=self.project, slug='shop', state=PreviewState.LIVE, last_deployed_at=timezone.now(),
        )
        self.host = FakeHost()
        self.subscription = Subscription.objects.get(organization=self.project.organization)

    def expire(self, *, days_ago: int = 0) -> None:
        """The trial ended `days_ago`, and the previews were withdrawn then."""
        self.subscription.status = SubscriptionStatus.EXPIRED
        self.subscription.expired_at = timezone.now() - timedelta(days=days_ago)
        self.subscription.save()
        if days_ago:
            PreviewEnvironment.objects.filter(pk=self.environment.pk).update(withdrawn_at=self.subscription.expired_at)

    def test_should_hold_the_workspaces_previews_as_the_trial_expires(self) -> None:
        self.expire()

        held = WithdrawnPreviews(PreviewLifecycle(self.host)).sleep(self.project.organization)

        self.environment.refresh_from_db()
        self.assertEqual((held, self.environment.state, self.environment.held), (1, PreviewState.SLEEPING, True))
        self.assertEqual(self.host.named('hold'), [('hold', self.environment.ref, True)])

    def test_should_hear_the_expiry_from_billing(self) -> None:
        self.expire()

        with mock.patch('apps.previews.services.environments.preview_lifecycle.PreviewHostClient') as host:
            workspace_expired.send(sender=Subscription, organization=self.project.organization, subscription=self.subscription)

        self.environment.refresh_from_db()
        self.assertEqual(self.environment.state, PreviewState.SLEEPING)
        host.return_value.hold.assert_called_once_with(self.environment.ref, True)
        self.assertTrue(self.environment.held)

    def test_should_refuse_to_deploy_for_an_expired_workspace(self) -> None:
        self.expire()

        self.assertIn('Your trial has ended', PreviewOverview(config()).for_project(self.project, can_see_billing=True).reason)

    def test_should_hold_a_preview_the_expiry_signal_missed(self) -> None:
        # Held, the host shows a paused page to a visitor instead of waking it.
        self.expire()
        self.host.hosted = [{'ref': self.environment.ref, 'running': True, 'received_bytes': 10}]

        report = PreviewSync(host=self.host, config=config()).run()

        self.environment.refresh_from_db()
        self.assertEqual((report.held, self.environment.state), (1, PreviewState.SLEEPING))
        self.assertTrue(self.environment.held)

    def test_should_keep_a_preview_until_the_kept_days_pass(self) -> None:
        self.expire(days_ago=3)

        self.assertEqual(WithdrawnPreviews().remove_due(), 0)
        self.assertTrue(PreviewEnvironment.objects.filter(pk=self.environment.pk).exists())

    def test_should_remove_a_preview_expired_longer_than_kept(self) -> None:
        self.expire(days_ago=8)

        self.assertEqual(WithdrawnPreviews().remove_due(), 1)
        self.assertFalse(PreviewEnvironment.objects.filter(pk=self.environment.pk).exists())


@override_settings(**PREVIEW_SETTINGS, BILLING_ENABLED=True, BILLING_MODE='plan')
class OverduePreviewTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.environment = PreviewEnvironment.objects.create(
            project=self.project, slug='shop', state=PreviewState.LIVE, last_deployed_at=timezone.now(),
        )
        self.host = FakeHost()
        self.host.hosted = [{'ref': self.environment.ref, 'running': True, 'received_bytes': 0}]
        self.subscription = Subscription.objects.get(organization=self.project.organization)

    def overdue(self) -> None:
        """A payment past due well beyond its grace."""
        self.subscription.status = SubscriptionStatus.PAST_DUE
        self.subscription.current_period_end = timezone.now() - timedelta(days=10)
        self.subscription.save()

    def sync(self):
        report = PreviewSync(host=self.host, config=config()).run()
        self.environment.refresh_from_db()
        return report

    def test_should_sleep_a_preview_once_payment_is_long_overdue(self) -> None:
        self.overdue()

        report = self.sync()

        self.assertEqual((report.held, self.environment.state), (1, PreviewState.SLEEPING))
        self.assertIsNotNone(self.environment.withdrawn_at)

    def test_should_remove_it_once_kept_long_enough(self) -> None:
        self.overdue()
        self.sync()
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(
            withdrawn_at=timezone.now() - timedelta(days=8),
        )

        self.assertEqual(WithdrawnPreviews().remove_due(), 1)

    def test_should_let_go_once_the_workspace_is_in_good_standing(self) -> None:
        PreviewEnvironment.objects.filter(pk=self.environment.pk).update(withdrawn_at=timezone.now(), held=True)

        self.sync()

        self.assertIsNone(self.environment.withdrawn_at)
        self.assertFalse(self.environment.held)
        self.assertIn(('hold', self.environment.ref, False), self.host.calls)
