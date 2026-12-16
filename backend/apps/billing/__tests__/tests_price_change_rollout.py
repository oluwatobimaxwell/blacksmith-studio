"""A changed plan price reaching existing subscribers at renewal."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.core import mail
from django.test import TestCase
from django.utils import timezone

from apps.billing.models import PlanPrice, ProviderPrice
from apps.billing.providers.fake import FakePaymentProvider
from apps.billing.services import PriceChangeRollout
from apps.billing.services.subscriptions.vendor_subscription import VendorSubscription
from apps.billing.__tests__.factories import make_subject, upgrade_subject_to_plan

PROVIDER = 'apps.billing.providers.registry.get_provider'


class PriceChangeRolloutTests(TestCase):
    def setUp(self) -> None:
        FakePaymentProvider.reset()
        patcher = mock.patch(PROVIDER, return_value=FakePaymentProvider())
        patcher.start()
        self.addCleanup(patcher.stop)
        plan_price = PlanPrice.objects.get(plan__slug='plus', currency='usd', interval='month')
        self.old = ProviderPrice.objects.create(
            plan_price=plan_price, provider='fake', external_id='price_old', amount_minor=1_400, active=False,
        )
        self.new = ProviderPrice.objects.create(
            plan_price=plan_price, provider='fake', external_id='price_new', amount_minor=1_600,
        )
        self.subscription = upgrade_subject_to_plan(make_subject(), 'plus')
        self.renew_in(days=5)

    def renew_in(self, *, days: int, **fields) -> None:
        sub = self.subscription
        sub.provider = 'fake'
        sub.provider_subscription_id = 'sub_1'
        sub.provider_price = self.old
        sub.current_period_end = timezone.now() + timedelta(days=days)
        for name, value in fields.items():
            setattr(sub, name, value)
        sub.save()

    def test_should_move_a_subscriber_a_week_before_renewal_and_tell_them(self) -> None:
        [move] = PriceChangeRollout().run()

        self.subscription.refresh_from_db()
        self.assertEqual(self.subscription.provider_price, self.new)
        self.assertIn(('move_to_price', {'id': 'sub_1', 'price_id': 'price_new'}), FakePaymentProvider.journal)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('$16', mail.outbox[0].body)

    def test_should_move_each_subscriber_once(self) -> None:
        PriceChangeRollout().run()

        self.assertEqual(PriceChangeRollout().run(), [])
        self.assertEqual(len(mail.outbox), 1)

    def test_should_wait_until_the_week_before_renewal(self) -> None:
        self.renew_in(days=10)

        self.assertEqual(PriceChangeRollout().run(), [])

    def test_should_leave_a_cancelling_subscription_alone(self) -> None:
        self.renew_in(days=5, cancel_at_period_end=True)

        self.assertEqual(PriceChangeRollout().run(), [])

    def test_should_not_move_to_a_price_that_was_taken_away(self) -> None:
        self.new.active = False
        self.new.save()

        self.assertEqual(PriceChangeRollout().run(), [])
        self.assertEqual(len(mail.outbox), 0)


class SubscriptionPriceSyncTests(TestCase):
    def test_should_record_which_vendor_price_a_subscription_is_on(self) -> None:
        plan_price = PlanPrice.objects.get(plan__slug='max', currency='usd', interval='month')
        price = ProviderPrice.objects.create(plan_price=plan_price, provider='stripe', external_id='price_max', amount_minor=2_900)
        ours = VendorSubscription('stripe', {'items': {'data': [{'price': {'id': 'price_max'}}]}})
        unknown = VendorSubscription('stripe', {'items': {'data': [{'price': 'price_x'}]}})

        self.assertEqual(ours.provider_price, price)
        self.assertIsNone(unknown.provider_price)
