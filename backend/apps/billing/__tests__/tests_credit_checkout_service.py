"""`CheckoutService.create_credit_session` — freeform validation +
delegate to `StripePaymentProvider.create_credit_session`."""

from __future__ import annotations


from django.test import TestCase, override_settings

from apps.billing.services import BillingSubjectService, CheckoutService, CreditAmountOutOfRange
from apps.billing.__tests__._stripe_fixtures import mock_stripe
from apps.billing.__tests__.factories import make_user


@override_settings(DEFAULT_PAYMENT_PROVIDER='stripe', STRIPE_API_KEY='sk_test_x')
class CreateCreditSessionTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='buyer@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)

    def _patch_stripe(self):
        return mock_stripe(
            **{
                'Customer.create.return_value': {'id': 'cus_x'},
                'checkout.Session.create.return_value': {
                    'id': 'cs_credits_x', 'url': 'https://stripe.test/credits',
                },
            },
        )

    def test_creates_session_with_ad_hoc_price_data(self) -> None:
        with self._patch_stripe() as stripe_mod:
            url = CheckoutService().create_credit_session(
                subject=self.subject,
                credits=1000,
                success_url='https://app/credits/success',
                cancel_url='https://app/credits/cancel',
            )

        self.assertEqual(url, 'https://stripe.test/credits')
        kwargs = stripe_mod.checkout.Session.create.call_args.kwargs
        self.assertEqual(kwargs['mode'], 'payment')
        line = kwargs['line_items'][0]
        # Stripe gets a single-line total (no per-unit), so sub-cent
        # topup rates work cleanly.
        self.assertEqual(line['quantity'], 1)
        # 1000 credits × $0.005 = $5 = 500 cents.
        self.assertEqual(line['price_data']['unit_amount'], 500)
        self.assertEqual(line['price_data']['currency'], 'usd')
        self.assertEqual(line['price_data']['product_data']['name'], '1,000 AI credits')
        # Metadata carries user_id, kind, and credits so the webhook can
        # resolve the subject + credit amount on completion.
        self.assertEqual(
            kwargs['metadata']['org_id'],
            str(self.subject.organization.pk),
        )
        self.assertEqual(kwargs['metadata']['kind'], 'credits')
        self.assertEqual(kwargs['metadata']['credits'], '1000')

    def test_below_min_raises_value_error(self) -> None:
        with self._patch_stripe():
            with self.assertRaises(CreditAmountOutOfRange):
                CheckoutService().create_credit_session(
                    subject=self.subject, credits=50,
                    success_url='x', cancel_url='y',
                )

    def test_no_upper_bound(self) -> None:
        """The floor is a real constraint — the provider will not take a
        charge below its minimum. A ceiling was ours, and it cost more
        in refused purchases than it saved in typos."""
        with self._patch_stripe():
            CheckoutService().create_credit_session(
                subject=self.subject, credits=1_000_000,
                success_url='x', cancel_url='y',
            )
