"""`StripePaymentProvider`'s extra seats: a second item on the vendor
subscription, kept on the plan's extra-seat price. Stripe is mocked at
the SDK boundary."""

from __future__ import annotations


from django.test import TestCase, override_settings

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_workspace, on_plan

from apps.billing.enums import PayWhen
from apps.billing.models import Subscription
from apps.billing.providers.stripe import StripePaymentProvider
from apps.billing.services import BillingSubjectService
from apps.billing.__tests__._stripe_fixtures import mock_stripe
from apps.billing.__tests__.factories import invoice_line, invoice_previews, publish_price

PLAN_ITEM = {'id': 'si_plan', 'quantity': 1, 'price': {'id': 'price_team', 'recurring': {'interval': 'month'}, 'metadata': {}}}
SEAT_ITEM = {'id': 'si_seats', 'quantity': 2, 'price': {'id': 'price_team_seat', 'metadata': {'kind': 'extra_seat'}}}


@override_settings(STRIPE_API_KEY='sk_test_x')
class StripeSeatTests(TestCase):
    def setUp(self) -> None:
        team = on_plan(make_workspace(OrganizationKind.TEAM), 'team_plus')
        Subscription.objects.filter(organization=team).update(provider='stripe', provider_subscription_id='sub_x')
        self.subject = BillingSubjectService().for_organization(team)
        publish_price('team_plus', 'month', 'price_team')
        publish_price('team_plus', 'month', 'price_team_seat', kind='extra_seat')
        publish_price('team_max', 'month', 'price_team_pro')
        publish_price('team_max', 'month', 'price_team_pro_seat', kind='extra_seat')

    def modify_with(self, items: list[dict], call, *, lines: list[dict] = (), updated: dict | None = None):
        """The first modify Stripe was asked for, with the upcoming invoice
        holding `lines` and the modify answering `updated`."""
        with mock_stripe() as stripe_mod:
            stripe_mod.Subscription.retrieve.return_value = {'id': 'sub_x', 'items': {'data': items}, 'metadata': {}}
            stripe_mod.Invoice.create_preview.return_value = {'currency': 'usd', 'lines': {'data': list(lines)}}
            stripe_mod.Subscription.modify.return_value = updated or {'id': 'sub_x', 'pending_update': None}
            self.result = call(StripePaymentProvider())
        return stripe_mod.Subscription.modify.call_args_list[0].kwargs

    def test_should_add_the_extra_seat_price_beside_the_plan(self) -> None:
        items = self.modify_with([PLAN_ITEM], lambda p: p.set_extra_seats(subject=self.subject, quantity=3, pay_when=PayWhen.NEXT_PAYMENT))['items']

        self.assertEqual(items, [{'price': 'price_team_seat', 'quantity': 3}])

    def test_should_change_the_seats_already_there(self) -> None:
        items = self.modify_with(
            [PLAN_ITEM, SEAT_ITEM], lambda p: p.set_extra_seats(subject=self.subject, quantity=5, pay_when=PayWhen.NEXT_PAYMENT),
        )['items']

        self.assertEqual(items, [{'id': 'si_seats', 'quantity': 5}])

    def test_should_take_the_seats_off_at_zero(self) -> None:
        items = self.modify_with([PLAN_ITEM, SEAT_ITEM], lambda p: p.set_extra_seats(subject=self.subject, quantity=0, pay_when=PayWhen.NEXT_PAYMENT))['items']

        self.assertEqual(items, [{'id': 'si_seats', 'deleted': True}])

    def test_should_carry_extra_seats_to_the_new_plans_price(self) -> None:
        items = self.modify_with(
            [SEAT_ITEM, PLAN_ITEM],
            lambda p: p.apply_subscription_change(subject=self.subject, plan_slug='team_max', interval='month'),
        )['items']

        self.assertEqual(items, [
            {'id': 'si_plan', 'price': 'price_team_pro'},
            {'id': 'si_seats', 'price': 'price_team_pro_seat', 'quantity': 2},
        ])

    def test_should_set_the_chosen_seats_on_the_new_plan(self) -> None:
        items = self.modify_with(
            [PLAN_ITEM, SEAT_ITEM],
            lambda p: p.apply_subscription_change(subject=self.subject, plan_slug='team_max', interval='month', extra_seats=5),
        )['items']

        self.assertEqual(items[1], {'id': 'si_seats', 'price': 'price_team_pro_seat', 'quantity': 5})

    def test_should_add_seats_chosen_with_a_plan_that_had_none(self) -> None:
        items = self.modify_with(
            [PLAN_ITEM],
            lambda p: p.apply_subscription_change(subject=self.subject, plan_slug='team_max', interval='month', extra_seats=2),
        )['items']

        self.assertEqual(items[1], {'price': 'price_team_pro_seat', 'quantity': 2})

    def test_should_take_the_seats_off_when_none_are_chosen_with_the_plan(self) -> None:
        items = self.modify_with(
            [PLAN_ITEM, SEAT_ITEM],
            lambda p: p.apply_subscription_change(subject=self.subject, plan_slug='team_max', interval='month', extra_seats=0),
        )['items']

        self.assertEqual(items[1], {'id': 'si_seats', 'deleted': True})

    def test_should_check_out_extra_seats_beside_the_plan(self) -> None:
        with mock_stripe() as stripe_mod:
            stripe_mod.checkout.Session.create.return_value = {'url': 'https://stripe.test/cs'}
            StripePaymentProvider().create_subscription_session(
                subject=self.subject, plan_slug='team_plus', interval='monthly',
                success_url='x', cancel_url='y', extra_seats=3,
            )
        line_items = stripe_mod.checkout.Session.create.call_args.kwargs['line_items']

        self.assertEqual(line_items, [{'price': 'price_team', 'quantity': 1}, {'price': 'price_team_seat', 'quantity': 3}])

    def test_should_check_out_extra_trials_paid_once_with_the_first_payment(self) -> None:
        with mock_stripe() as stripe_mod:
            stripe_mod.checkout.Session.create.return_value = {'url': 'https://stripe.test/cs'}
            StripePaymentProvider().create_subscription_session(
                subject=self.subject, plan_slug='team_plus', interval='monthly',
                success_url='x', cancel_url='y', extra_trials=2, extra_trials_usd_cents=2_400,
            )
        sent = stripe_mod.checkout.Session.create.call_args.kwargs

        self.assertEqual(sent['line_items'][1]['price_data']['unit_amount'], 2_400)
        self.assertNotIn('recurring', sent['line_items'][1]['price_data'])
        self.assertEqual(sent['metadata']['extra_trials'], '2')

    def test_should_charge_more_seats_now_and_apply_them_once_paid(self) -> None:
        sent = self.modify_with(
            [PLAN_ITEM, SEAT_ITEM], lambda p: p.set_extra_seats(subject=self.subject, quantity=5, pay_when=PayWhen.NOW),
        )

        self.assertEqual((sent['proration_behavior'], sent['payment_behavior']), ('always_invoice', 'pending_if_incomplete'))
        self.assertTrue(self.result.applied)

    def test_should_add_more_seats_to_the_next_invoice(self) -> None:
        sent = self.modify_with(
            [PLAN_ITEM, SEAT_ITEM], lambda p: p.set_extra_seats(subject=self.subject, quantity=5, pay_when=PayWhen.NEXT_PAYMENT),
        )

        self.assertEqual(sent['proration_behavior'], 'create_prorations')
        self.assertNotIn('payment_behavior', sent)
        self.assertTrue(self.result.applied)

    def test_should_hold_seats_back_until_the_card_pays(self) -> None:
        self.modify_with(
            [PLAN_ITEM, SEAT_ITEM], lambda p: p.set_extra_seats(subject=self.subject, quantity=5, pay_when=PayWhen.NOW),
            updated={'pending_update': {'subscription_items': []}, 'latest_invoice': {'hosted_invoice_url': 'https://pay.test/in_1'}},
        )

        self.assertEqual((self.result.applied, self.result.payment_url), (False, 'https://pay.test/in_1'))

    def test_should_refund_nothing_for_fewer_seats(self) -> None:
        sent = self.modify_with(
            [PLAN_ITEM, SEAT_ITEM], lambda p: p.set_extra_seats(subject=self.subject, quantity=1, pay_when=PayWhen.NOW),
        )

        self.assertEqual(sent['proration_behavior'], 'none')
        self.assertNotIn('payment_behavior', sent)

    def test_should_charge_a_move_to_yearly_at_once(self) -> None:
        publish_price('team_plus', 'year', 'price_team_year')
        publish_price('team_plus', 'year', 'price_team_year_seat', kind='extra_seat')

        sent = self.modify_with(
            [PLAN_ITEM], lambda p: p.apply_subscription_change(subject=self.subject, plan_slug='team_plus', interval='annual'),
            lines=[invoice_line(-2000, proration=True), invoice_line(90000, proration=False)],
        )

        self.assertEqual(sent['payment_behavior'], 'pending_if_incomplete')

    def test_should_quote_todays_charge_apart_from_the_next_payment(self) -> None:
        with mock_stripe() as stripe_mod:
            stripe_mod.Subscription.retrieve.return_value = {'id': 'sub_x', 'items': {'data': [PLAN_ITEM, SEAT_ITEM]}, 'metadata': {}}
            prorations = [
                invoice_line(-750, proration=True, description='Unused time on 2 seats'),
                invoice_line(3750, proration=True, description='Remaining time on 7 seats'),
            ]
            stripe_mod.Invoice.create_preview.side_effect = invoice_previews(
                now={'amount_due': 3000, 'currency': 'usd', 'lines': {'data': prorations}},
                # Still owed from an earlier change: on the next invoice, not today's.
                regular={'lines': {'data': [
                    *prorations, invoice_line(15000, proration=True),
                    invoice_line(37500, proration=False), invoice_line(5250, proration=False),
                ]}},
            )
            preview = StripePaymentProvider().preview_extra_seats(subject=self.subject, quantity=7)

        self.assertEqual((preview.prorated_amount_cents, preview.next_amount_cents), (3000, 42750))
        self.assertEqual(len(preview.line_items), 2)

    def test_should_quote_nothing_today_for_fewer_seats(self) -> None:
        with mock_stripe() as stripe_mod:
            stripe_mod.Subscription.retrieve.return_value = {'id': 'sub_x', 'items': {'data': [PLAN_ITEM, SEAT_ITEM]}, 'metadata': {}}
            stripe_mod.Invoice.create_preview.side_effect = invoice_previews(
                now={'amount_due': 0, 'lines': {'data': [invoice_line(-750, proration=True)]}},
                regular={'lines': {'data': [
                    invoice_line(15000, proration=True), invoice_line(-750, proration=True),
                    invoice_line(38250, proration=False),
                ]}},
            )
            preview = StripePaymentProvider().preview_extra_seats(subject=self.subject, quantity=1)

        self.assertEqual((preview.prorated_amount_cents, preview.line_items, preview.next_amount_cents), (0, [], 38250))
