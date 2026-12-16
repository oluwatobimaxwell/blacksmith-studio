"""`PlanChangeService` + `StripePaymentProvider.apply_subscription_change`
integration."""

from __future__ import annotations


from django.test import TestCase, override_settings

from apps.billing.exceptions import NoProviderSubscription
from apps.billing.services import BillingSubjectService, PlanChangeService
from apps.billing.__tests__._stripe_fixtures import mock_stripe
from apps.billing.__tests__.factories import invoice_line, make_user, publish_price


@override_settings(
    DEFAULT_PAYMENT_PROVIDER='stripe',
    STRIPE_API_KEY='sk_test_x',
)
class PlanChangeServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='changer@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        publish_price('max', 'month', 'price_premium_monthly')
        publish_price('max', 'year', 'price_premium_annual')

    def test_no_provider_subscription_raises(self) -> None:
        # Trial subjects can't change plans via the change endpoint:
        # they go through Checkout, and the view answers 409.
        with mock_stripe():
            with self.assertRaises(NoProviderSubscription):
                PlanChangeService().change(
                    subject=self.subject,
                    plan_slug='max',
                    interval='monthly',
                )

    def test_modifies_subscription_with_new_price(self) -> None:
        sub = self.subject.subscription
        sub.provider = 'stripe'
        sub.provider_subscription_id = 'sub_existing'
        sub.status = 'active'
        sub.save()

        existing_sub = {
            'id': 'sub_existing',
            'items': {'data': [{'id': 'si_existing', 'quantity': 1, 'price': {
                'id': 'price_lite', 'unit_amount': 1000, 'recurring': {'interval': 'month'},
            }}]},
            'metadata': {'org_id': str(self.subject.organization.pk)},
        }
        with mock_stripe() as stripe_mod:
            stripe_mod.Subscription.retrieve.return_value = existing_sub
            stripe_mod.Invoice.create_preview.return_value = {'lines': {'data': [
                invoice_line(1500, proration=True), invoice_line(3000, proration=False),
            ]}}
            stripe_mod.Subscription.modify.return_value = {'id': 'sub_existing', 'pending_update': None}
            change = PlanChangeService().change(
                subject=self.subject,
                plan_slug='max',
                interval='monthly',
            )

        items_call, metadata_call = stripe_mod.Subscription.modify.call_args_list
        self.assertEqual(items_call.args[0], 'sub_existing')
        self.assertEqual(items_call.kwargs['items'], [{'id': 'si_existing', 'price': 'price_premium_monthly'}])
        self.assertEqual(items_call.kwargs['proration_behavior'], 'always_invoice')
        self.assertEqual(items_call.kwargs['payment_behavior'], 'pending_if_incomplete')
        self.assertTrue(change.applied)
        # The plan's slug lands once paid; existing metadata is kept.
        self.assertEqual(metadata_call.kwargs['metadata']['plan_slug'], 'max')
        self.assertEqual(metadata_call.kwargs['metadata']['org_id'], str(self.subject.organization.pk))

    def test_local_subscription_row_is_not_mutated_directly(self) -> None:
        # The provider is the source of truth. Local rows update via
        # the `customer.subscription.updated` webhook, not here.
        sub = self.subject.subscription
        sub.provider = 'stripe'
        sub.provider_subscription_id = 'sub_existing'
        sub.plan_slug = 'lite'
        sub.status = 'active'
        sub.save()

        with mock_stripe() as stripe_mod:
            stripe_mod.Subscription.retrieve.return_value = {
                'id': 'sub_existing',
                'items': {'data': [{'id': 'si_x', 'price': {'id': 'price_lite', 'recurring': {'interval': 'month'}}}]},
                'metadata': {},
            }
            PlanChangeService().change(
                subject=self.subject,
                plan_slug='max',
                interval='monthly',
            )

        sub.refresh_from_db()
        self.assertEqual(sub.plan_slug, 'lite')
