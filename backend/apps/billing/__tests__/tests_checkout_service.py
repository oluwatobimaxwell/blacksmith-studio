"""`CheckoutService` + `StripePaymentProvider.create_subscription_session`
integration. Stripe calls are mocked at the SDK boundary."""

from __future__ import annotations


from django.test import TestCase, override_settings

from apps.billing.services import BillingSubjectService, CheckoutService
from apps.billing.models import ProviderPrice
from apps.billing.__tests__._stripe_fixtures import mock_stripe
from apps.billing.__tests__.factories import make_user, publish_price, upgrade_subject_to_plan


@override_settings(
    DEFAULT_PAYMENT_PROVIDER='stripe',
    STRIPE_API_KEY='sk_test_x',
    SITE_URL='http://localhost:8000',
)
class CreateSubscriptionSessionTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='upgrader@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        publish_price('max', 'month', 'price_premium_monthly')
        publish_price('max', 'year', 'price_premium_annual')

    def _patch_stripe(self, *, customer_id='cus_x', session_url='https://stripe.test/session_x'):
        return mock_stripe(
            **{
                'Customer.create.return_value': {'id': customer_id},
                'checkout.Session.create.return_value': {
                    'id': 'cs_x', 'url': session_url,
                },
            },
        )

    def test_creates_session_and_returns_url(self) -> None:
        with self._patch_stripe() as stripe_mod:
            url = CheckoutService().create_subscription_session(
                subject=self.subject,
                plan_slug='max',
                interval='monthly',
                success_url='http://localhost:8000/settings/plans?checkout=success',
                cancel_url='http://localhost:8000/settings/plans?checkout=cancel',
            )

        self.assertEqual(url, 'https://stripe.test/session_x')
        stripe_mod.checkout.Session.create.assert_called_once()
        kwargs = stripe_mod.checkout.Session.create.call_args.kwargs
        self.assertEqual(kwargs['mode'], 'subscription')
        self.assertEqual(kwargs['customer'], 'cus_x')
        self.assertEqual(kwargs['line_items'][0]['price'], 'price_premium_monthly')
        self.assertEqual(kwargs['line_items'][0]['quantity'], 1)
        # Metadata carries the subject ref so the webhook can resolve it.
        self.assertEqual(
            kwargs['metadata']['org_id'],
            str(self.subject.organization.pk),
        )
        self.assertEqual(kwargs['metadata']['kind'], 'subscription')
        self.assertEqual(kwargs['metadata']['plan_slug'], 'max')
        # Subscription-side metadata mirrors the session so the resulting
        # `customer.subscription.created` event also has a subject ref.
        self.assertEqual(
            kwargs['subscription_data']['metadata']['org_id'],
            str(self.subject.organization.pk),
        )
        # The trial is the workspace's own, before any checkout, so a
        # paid plan is checked out without a Stripe-side trial window.
        self.assertNotIn('trial_period_days', kwargs['subscription_data'])

    def test_annual_uses_annual_price(self) -> None:
        with self._patch_stripe() as stripe_mod:
            CheckoutService().create_subscription_session(
                subject=self.subject, plan_slug='max', interval='annual',
                success_url='x', cancel_url='y',
            )
        kwargs = stripe_mod.checkout.Session.create.call_args.kwargs
        self.assertEqual(kwargs['line_items'][0]['price'], 'price_premium_annual')

    def test_reuses_cached_customer_id(self) -> None:
        # Pre-populate the subscription with a Stripe customer id; the
        # provider should NOT call Customer.create again.
        sub = self.subject.subscription
        sub.provider = 'stripe'
        sub.provider_customer_id = 'cus_cached'
        sub.save()

        with self._patch_stripe() as stripe_mod:
            CheckoutService().create_subscription_session(
                subject=self.subject, plan_slug='max', interval='monthly',
                success_url='x', cancel_url='y',
            )

        stripe_mod.Customer.create.assert_not_called()
        kwargs = stripe_mod.checkout.Session.create.call_args.kwargs
        self.assertEqual(kwargs['customer'], 'cus_cached')

    def test_should_refuse_a_plan_no_vendor_price_was_published_for(self) -> None:
        ProviderPrice.objects.filter(external_id='price_premium_monthly').delete()

        with self._patch_stripe():
            with self.assertRaises(ValueError):
                CheckoutService().create_subscription_session(
                    subject=self.subject, plan_slug='max',
                    interval='monthly',
                    success_url='x', cancel_url='y',
                )

    def test_trial_plan_has_no_price_id_and_raises(self) -> None:
        upgrade_subject_to_plan(self.subject, 'plus')
        with self._patch_stripe():
            with self.assertRaises(ValueError):
                CheckoutService().create_subscription_session(
                    subject=self.subject, plan_slug='plus',
                    interval='monthly',
                    success_url='x', cancel_url='y',
                )


@override_settings(DEFAULT_PAYMENT_PROVIDER='stripe', STRIPE_API_KEY='sk_test_x')
class CancelSubscriptionTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='canceler@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        sub = self.subject.subscription
        sub.provider = 'stripe'
        sub.provider_subscription_id = 'sub_x'
        sub.save()

    def test_at_period_end_calls_modify(self) -> None:
        with mock_stripe() as stripe_mod:
            CheckoutService().cancel_subscription(
                subject=self.subject, at_period_end=True,
            )
        stripe_mod.Subscription.modify.assert_called_once_with(
            'sub_x', cancel_at_period_end=True,
        )
        stripe_mod.Subscription.cancel.assert_not_called()

    def test_immediate_cancel_calls_cancel(self) -> None:
        with mock_stripe() as stripe_mod:
            CheckoutService().cancel_subscription(
                subject=self.subject, at_period_end=False,
            )
        stripe_mod.Subscription.cancel.assert_called_once_with('sub_x')

    def test_no_subscription_id_is_noop(self) -> None:
        sub = self.subject.subscription
        sub.provider_subscription_id = ''
        sub.save()
        with mock_stripe() as stripe_mod:
            CheckoutService().cancel_subscription(
                subject=self.subject, at_period_end=True,
            )
        stripe_mod.Subscription.modify.assert_not_called()
        stripe_mod.Subscription.cancel.assert_not_called()
