"""`/me` endpoint surfaces per-workspace `subscription_summary` on
each entry in `workspaces` — the FE's single read for plan, status,
and AI credit buckets. The default (signup-seeded)
workspace lands first, so `workspaces[0].subscription_summary` is
the equivalent of the pre-Phase-D top-level field."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.billing.__tests__.factories import make_user, topup_wallet, upgrade_subject_to_plan
from apps.billing.services import BillingSubjectService


def _default_summary(body: dict) -> dict:
    """The subscription summary for the caller's default workspace —
    the first entry in `workspaces`. Every user has one, so this is
    always present."""
    return body['workspaces'][0]['subscription_summary']


class MeSubscriptionSummaryTests(APITestCase):
    def test_default_user_lands_on_the_trial(self) -> None:
        # New signups land trialing on the trial plan — no plan picker on
        # the way in. When `trial_end` passes without a plan, the
        # workspace expires.
        user = make_user(email='fresh@x.io')
        self.client.force_authenticate(user)
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, 200)
        summary = _default_summary(response.json())

        self.assertEqual(summary['plan_slug'], 'trial')
        self.assertEqual(summary['status'], 'trialing')
        self.assertIsNotNone(summary['trial_end'])
        self.assertFalse(summary['cancel_at_period_end'])
        self.assertFalse(summary['past_due'])
        self.assertFalse(summary['expired'])
        self.assertIsNone(summary['grandfathered_until'])

    def test_max_user_reports_its_plan_and_credits(self) -> None:
        user = make_user(email='max@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        upgrade_subject_to_plan(subject, 'max')
        self.client.force_authenticate(user)
        response = self.client.get('/api/auth/me/')
        summary = _default_summary(response.json())
        self.assertEqual(summary['plan_name'], 'Max')
        self.assertNotIn('entitlements', summary)
        self.assertEqual(summary['ai_credits']['included_remaining_month'], 7_500)

    def test_purchased_balance_reflects_wallet(self) -> None:
        user = make_user(email='topup@x.io')
        topup_wallet(BillingSubjectService().for_user_subject(user), 250)
        self.client.force_authenticate(user)
        response = self.client.get('/api/auth/me/')
        summary = _default_summary(response.json())
        self.assertEqual(summary['ai_credits']['purchased_balance'], 250)
