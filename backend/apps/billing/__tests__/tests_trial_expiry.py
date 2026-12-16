"""A trial ending without a plan, and what an expired workspace may do. A
school's trial expires; a personal one moves to the free plan."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.exceptions import WorkspaceExpired
from apps.billing.models import TrialSettings
from apps.billing.quota_resolution import TRIAL_ENDED_DETAIL, describe_refusal
from apps.billing.services import QuotaService, TrialExpiry, WorkspaceStanding
from apps.billing.signals import workspace_expired
from apps.billing.__tests__.factories import make_academy_subject, make_subject, upgrade_subject_to_plan


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class TrialExpiryTests(TestCase):
    def setUp(self) -> None:
        self.subject = make_academy_subject()
        self.subscription = self.subject.subscription

    def end_trial(self, *, days_ago: int = 1, **fields) -> None:
        self.subscription.trial_end = timezone.now() - timedelta(days=days_ago)
        for name, value in fields.items():
            setattr(self.subscription, name, value)
        self.subscription.save()

    def test_should_start_a_new_workspace_on_the_configured_trial(self) -> None:
        trial = TrialSettings.for_kind('school')

        self.assertEqual(self.subscription.plan_slug, trial.plan.slug)
        self.assertEqual(self.subscription.status, SubscriptionStatus.TRIALING)
        length = self.subscription.trial_end - self.subscription.created_at
        self.assertAlmostEqual(length.total_seconds(), timedelta(days=trial.length_days).total_seconds(), delta=60)

    def test_should_expire_a_trial_that_ended_without_a_plan(self) -> None:
        self.end_trial()
        heard = mock.Mock()
        workspace_expired.connect(heard, dispatch_uid='test-heard')
        self.addCleanup(workspace_expired.disconnect, dispatch_uid='test-heard')

        [expired] = TrialExpiry().run()

        self.subscription.refresh_from_db()
        self.assertEqual(self.subscription.status, SubscriptionStatus.EXPIRED)
        self.assertIsNotNone(self.subscription.expired_at)
        self.assertEqual(heard.call_args.kwargs['organization'], self.subject.organization)

    def test_should_move_a_personal_trial_that_ended_to_the_free_plan(self) -> None:
        subscription = make_subject().subscription
        subscription.trial_end = timezone.now() - timedelta(days=1)
        subscription.save()

        TrialExpiry().run()

        subscription.refresh_from_db()
        self.assertEqual(
            (subscription.plan_slug, subscription.status, subscription.trial_end), ('personal_free', SubscriptionStatus.ACTIVE, None),
        )

    def test_should_leave_a_trial_that_has_not_ended(self) -> None:
        self.assertEqual(TrialExpiry().run(), [])

    def test_should_leave_a_trial_a_paid_subscription_took_over(self) -> None:
        self.end_trial(provider_subscription_id='sub_paid')

        self.assertEqual(TrialExpiry().run(), [])

    @override_settings(BILLING_MODE='credit')
    def test_should_do_nothing_in_credit_mode(self) -> None:
        self.end_trial()

        self.assertEqual(TrialExpiry().run(), [])

    def expire_with_bought_credits(self, balance: int) -> None:
        self.end_trial()
        TrialExpiry().run()
        wallet = self.subject.wallet
        wallet.purchased_balance = balance
        wallet.save(update_fields=['purchased_balance'])

    def test_should_refuse_new_work_and_ai_once_expired(self) -> None:
        self.end_trial()
        TrialExpiry().run()
        self.subject.organization.refresh_from_db()

        with self.assertRaises(WorkspaceExpired):
            WorkspaceStanding(self.subject).require()
        with self.assertRaises(WorkspaceExpired):
            QuotaService().check_ai_credits_available(self.subject, 5)

    def test_should_let_ai_spend_bought_credits_once_expired(self) -> None:
        self.expire_with_bought_credits(50)

        self.assertTrue(QuotaService().check_ai_credits_available(self.subject, 5).allowed)
        QuotaService().spend_ai_credits(self.subject, 5)

        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 45)

    def test_should_still_refuse_new_work_with_bought_credits(self) -> None:
        self.expire_with_bought_credits(50)

        with self.assertRaises(WorkspaceExpired):
            WorkspaceStanding(self.subject).require()

    def test_should_refuse_ai_once_bought_credits_are_too_few(self) -> None:
        self.expire_with_bought_credits(3)

        with self.assertRaises(WorkspaceExpired):
            QuotaService().check_ai_credits_available(self.subject, 5)

    def test_should_settle_a_finished_call_from_bought_credits_once_expired(self) -> None:
        self.expire_with_bought_credits(2)

        overrun = QuotaService().spend_ai_credits(self.subject, 5)

        self.assertEqual(overrun, 3)
        self.subject.wallet.refresh_from_db()
        self.assertEqual(self.subject.wallet.purchased_balance, 0)

    def test_should_lift_the_block_when_a_plan_is_chosen(self) -> None:
        self.end_trial()
        TrialExpiry().run()

        upgrade_subject_to_plan(self.subject, 'school_starter')

        self.assertIsNone(WorkspaceStanding(self.subject).refusal)

    def test_should_explain_the_refusal_in_one_sentence(self) -> None:
        self.assertEqual(describe_refusal(WorkspaceExpired(plan_slug='trial')), TRIAL_ENDED_DETAIL)
