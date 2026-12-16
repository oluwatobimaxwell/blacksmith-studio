"""`write_block` on the subscription: why nothing new can be made, so a
screen can say so before anyone fills in a form."""

from __future__ import annotations

from datetime import timedelta

from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Subscription
from apps.billing.services import BillingSubjectService
from apps.billing.__tests__.factories import make_user


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class WriteBlockTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='block@x.io')
        self.org = BillingSubjectService().subject_org_for_user(self.user)
        self.client.force_authenticate(self.user)

    def block(self) -> str:
        return self.client.get('/api/billing/subscription/').json()['write_block']

    def set_status(self, status: str, **fields) -> None:
        Subscription.objects.filter(organization=self.org).update(status=status, **fields)

    def test_should_be_blank_while_the_trial_runs(self) -> None:
        self.assertEqual(self.block(), '')

    def test_should_say_the_trial_ended(self) -> None:
        self.set_status(SubscriptionStatus.EXPIRED)

        self.assertEqual(self.block(), 'trial_ended')

    def test_should_say_payment_is_overdue_past_its_grace(self) -> None:
        self.set_status(SubscriptionStatus.PAST_DUE, current_period_end=timezone.now() - timedelta(days=10))

        self.assertEqual(self.block(), 'past_due')

    def test_should_not_block_a_payment_still_in_its_grace(self) -> None:
        self.set_status(SubscriptionStatus.PAST_DUE, current_period_end=timezone.now() - timedelta(days=1))

        self.assertEqual(self.block(), '')

    @override_settings(BILLING_MODE='credit')
    def test_should_not_block_in_credit_billing(self) -> None:
        self.set_status(SubscriptionStatus.EXPIRED)

        self.assertEqual(self.block(), '')
