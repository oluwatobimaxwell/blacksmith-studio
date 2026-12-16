"""A dearer Stripe plan is paid on Stripe's Checkout page, and made once
paid, rather than charged to the saved card behind the buyer's back."""

from __future__ import annotations


from django.test import TestCase, override_settings

from apps.billing.models import Subscription
from apps.billing.providers.stripe import StripePaymentProvider
from apps.billing.services import BillingSubjectService, PlanChangeService
from apps.billing.services import WebhookDispatcher
from apps.billing.__tests__._stripe_fixtures import mock_stripe
from apps.billing.__tests__.factories import invoice_line, invoice_previews, make_user, publish_price

EXISTING = {
    'id': 'sub_existing',
    'customer': 'cus_1',
    'status': 'active',
    'items': {'data': [{'id': 'si_existing', 'quantity': 1, 'price': {
        'id': 'price_plus', 'unit_amount': 1400, 'recurring': {'interval': 'month'}, 'metadata': {},
    }}]},
    'metadata': {},
}
PREVIEWS = invoice_previews(
    now={'amount_due': 1500, 'currency': 'usd', 'lines': {'data': [invoice_line(1500, proration=True)]}},
    regular={'lines': {'data': [invoice_line(1500, proration=True), invoice_line(2900, proration=False)]}},
)


@override_settings(DEFAULT_PAYMENT_PROVIDER='stripe', STRIPE_API_KEY='sk_test_x')
class StripePlanChangeCheckoutTests(TestCase):
    def setUp(self) -> None:
        self.subject = BillingSubjectService().for_user_subject(make_user(email='upgrade@x.io'))
        Subscription.objects.filter(pk=self.subject.subscription.pk).update(
            provider='stripe', provider_subscription_id='sub_existing', provider_customer_id='cus_1', status='active',
        )
        self.subject.subscription.refresh_from_db()
        publish_price('plus', 'month', 'price_plus')
        publish_price('max', 'month', 'price_max')

    def test_should_send_a_dearer_plan_to_stripe_checkout_instead_of_charging_the_card(self) -> None:
        with mock_stripe() as stripe_mod:
            stripe_mod.Subscription.retrieve.return_value = EXISTING
            stripe_mod.Invoice.create_preview.side_effect = PREVIEWS
            stripe_mod.checkout.Session.create.return_value = {'url': 'https://checkout.stripe.test/chg'}
            change = PlanChangeService().change(
                subject=self.subject, plan_slug='max', interval='monthly', success_url='https://app.test/billing',
            )

        session = stripe_mod.checkout.Session.create.call_args.kwargs
        self.assertEqual((change.applied, change.payment_url), (False, 'https://checkout.stripe.test/chg'))
        self.assertEqual(session['mode'], 'payment')
        self.assertEqual(session['line_items'][0]['price_data']['unit_amount'], 1500)
        self.assertEqual(session['metadata']['kind'], 'plan_change')
        self.assertEqual(session['invoice_creation'], {'enabled': True})
        stripe_mod.Subscription.modify.assert_not_called()

    def test_should_make_the_change_once_the_checkout_is_paid_from_what_it_took(self) -> None:
        event = {
            'id': 'evt_1', 'type': 'checkout.session.completed',
            'data': {'object': {
                'id': 'cs_1', 'mode': 'payment', 'payment_status': 'paid', 'amount_total': 1500,
                'metadata': {
                    'org_id': str(self.subject.organization.pk), 'kind': 'plan_change',
                    'plan_slug': 'max', 'interval': 'monthly', 'extra_seats': '',
                },
            }},
        }
        with mock_stripe() as stripe_mod:
            stripe_mod.Subscription.retrieve.return_value = EXISTING
            stripe_mod.Subscription.modify.return_value = {'id': 'sub_existing', 'pending_update': None}
            provider = StripePaymentProvider()
            WebhookDispatcher().dispatch(provider.parse_event(event))

        stripe_mod.Customer.create_balance_transaction.assert_called_once()
        balance = stripe_mod.Customer.create_balance_transaction.call_args
        self.assertEqual((balance.args[0], balance.kwargs['amount']), ('cus_1', -1500))
        items_call = stripe_mod.Subscription.modify.call_args_list[0]
        self.assertEqual(items_call.kwargs['items'], [{'id': 'si_existing', 'price': 'price_max'}])
        self.assertEqual(items_call.kwargs['payment_behavior'], 'pending_if_incomplete')
