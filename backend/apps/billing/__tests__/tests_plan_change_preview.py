"""`PlanChangeService.preview` + `StripePaymentProvider.preview_subscription_change`
integration. Stripe calls mocked at the SDK boundary."""

from __future__ import annotations


from django.test import TestCase, override_settings

from apps.billing.exceptions import NoProviderSubscription
from apps.billing.providers.base import ProrationPreview
from apps.billing.services import BillingSubjectService, PlanChangeService
from apps.billing.__tests__._stripe_fixtures import mock_stripe
from apps.billing.__tests__.factories import invoice_line, invoice_previews, make_user, publish_price


@override_settings(
    DEFAULT_PAYMENT_PROVIDER='stripe',
    STRIPE_API_KEY='sk_test_x',
)
class PlanChangeServicePreviewTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='preview@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        publish_price('max', 'month', 'price_premium_monthly')
        publish_price('max', 'year', 'price_premium_annual')

    def test_should_refuse_a_subject_with_no_provider_subscription(self) -> None:
        # Trial subjects haven't been to Checkout yet: no proration to
        # compute, and never a $0 quote for a switch that would fail.
        with self.assertRaises(NoProviderSubscription):
            PlanChangeService().preview(subject=self.subject, plan_slug='max', interval='monthly')

    def test_returns_todays_charge_and_the_next_payment(self) -> None:
        sub = self.subject.subscription
        sub.provider = 'stripe'
        sub.provider_subscription_id = 'sub_existing'
        sub.status = 'active'
        sub.save()

        existing_sub = {
            'id': 'sub_existing',
            'items': {'data': [{'id': 'si_existing', 'price': {'id': 'price_lite', 'recurring': {'interval': 'month'}}}]},
        }
        upcoming_invoice = {
            'currency': 'USD',
            'next_payment_attempt': 1735689600,  # 2025-01-01 00:00:00 UTC
            'lines': {'data': [
                invoice_line(1500, proration=True, description='Remaining time on Max'),
                invoice_line(-266, proration=True, description='Unused time on Lite'),
                invoice_line(3000, proration=False, description='Max'),
            ]},
        }

        with mock_stripe() as stripe_mod:
            stripe_mod.Subscription.retrieve.return_value = existing_sub
            stripe_mod.Invoice.create_preview.side_effect = invoice_previews(
                now={'amount_due': 1234, 'currency': 'USD', 'lines': {'data': upcoming_invoice['lines']['data'][:2]}},
                regular=upcoming_invoice,
            )
            preview = PlanChangeService().preview(
                subject=self.subject, plan_slug='max', interval='monthly',
            )

        kwargs = stripe_mod.Invoice.create_preview.call_args.kwargs
        self.assertEqual(kwargs['subscription'], 'sub_existing')
        self.assertEqual(kwargs['subscription_details']['items'], [{'id': 'si_existing', 'price': 'price_premium_monthly'}])
        self.assertEqual(preview.prorated_amount_cents, 1234)
        self.assertEqual(preview.next_amount_cents, 3000)
        self.assertEqual(preview.currency, 'usd')
        self.assertIsNotNone(preview.next_invoice_date)
        self.assertEqual([line.amount_cents for line in preview.line_items], [1500, -266])
