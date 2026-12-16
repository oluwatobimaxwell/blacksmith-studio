"""Seats bought beyond a plan's: extra learners or developers on the
subscription, extra trials for the month, and the credits they bring."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_workspace, on_plan

from apps.billing.enums import PayWhen
from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.models import ExtraTrialPurchase, Subscription
from apps.billing.providers.fake import FakePaymentProvider
from apps.billing.providers.base import NormalizedEvent, SubjectRef, SubscriptionChange
from apps.billing.services import BillingSubjectService, ExtraSeats, ExtraTrials, MonthlyBundle, SeatUsage
from apps.billing.plans import get_plan
from apps.billing.services.subscriptions.subscription_sync_service import SubscriptionSyncService


def use_fake_provider(test) -> None:
    FakePaymentProvider.reset()
    for target in ('apps.billing.providers.registry.get_provider',):
        patcher = mock.patch(target, return_value=FakePaymentProvider())
        patcher.start()
        test.addCleanup(patcher.stop)


def paid(workspace, slug: str):
    on_plan(workspace, slug)
    Subscription.objects.filter(organization=workspace).update(provider='fake', provider_subscription_id='sub_1')
    return workspace


def bundle(workspace) -> int:
    subject = BillingSubjectService().for_organization(workspace)
    return MonthlyBundle.credits(subject, get_plan(subject.subscription.plan_slug))


def trials_paid(workspace, session: str, quantity: int) -> NormalizedEvent:
    return NormalizedEvent(
        provider='fake', kind='checkout_completed_extra_trials', external_event_id=f'evt_{session}',
        event_type='checkout.session.completed', subject_ref=SubjectRef(kind='organization', id=str(workspace.pk)),
        payload={'data': {'object': {'id': session, 'amount_total': 1_200 * quantity, 'metadata': {'quantity': str(quantity)}}}},
    )


class ExtraSeatsTests(TestCase):
    def setUp(self) -> None:
        use_fake_provider(self)
        # A school sells seats on its subscription; a team pays only with credits and has none.
        self.team = paid(make_workspace(OrganizationKind.SCHOOL), 'school_starter')
        plan = get_plan('school_starter')
        self.base, self.seat, self.included = plan.monthly_credits, plan.extra_seat_credits, plan.included_seats

    def test_should_put_the_seats_on_the_subscription_and_count_them(self) -> None:
        ExtraSeats().set(self.team, 2)

        self.assertIn(('set_extra_seats', {'quantity': 2, 'pay_when': 'next_payment'}), FakePaymentProvider.journal)
        self.assertEqual(SeatUsage().included(self.team), self.included + 2)

    def test_should_hold_the_seats_credits_until_a_payment_covers_them(self) -> None:
        ExtraSeats().set(self.team, 2, PayWhen.NEXT_PAYMENT)
        self.assertEqual(bundle(self.team), self.base)

        SubscriptionSyncService().credit_paid_seats(Subscription.objects.get(organization=self.team))

        self.assertEqual(bundle(self.team), self.base + 2 * self.seat)

    def test_should_add_the_seats_credits_at_once_when_paid_now(self) -> None:
        ExtraSeats().set(self.team, 2, PayWhen.NOW)

        self.assertEqual(bundle(self.team), self.base + 2 * self.seat)

    def test_should_take_the_credits_of_seats_removed(self) -> None:
        ExtraSeats().set(self.team, 3, PayWhen.NOW)

        ExtraSeats().set(self.team, 1)

        self.assertEqual(bundle(self.team), self.base + self.seat)

    def test_should_credit_only_the_seats_paid_for_now(self) -> None:
        ExtraSeats().set(self.team, 2, PayWhen.NEXT_PAYMENT)

        ExtraSeats().set(self.team, 3, PayWhen.NOW)

        self.assertEqual(bundle(self.team), self.base + self.seat)

    def test_should_not_credit_waiting_seats_when_lowering_others(self) -> None:
        ExtraSeats().set(self.team, 1, PayWhen.NOW)
        ExtraSeats().set(self.team, 4, PayWhen.NEXT_PAYMENT)

        ExtraSeats().set(self.team, 3, PayWhen.NOW)

        self.assertEqual((SeatUsage().included(self.team), bundle(self.team)), (self.included + 3, self.base + self.seat))

    def test_should_ask_for_a_plan_before_selling_seats(self) -> None:
        Subscription.objects.filter(organization=self.team).update(provider_subscription_id='')

        with self.assertRaises(ExtraSeatsRefused):
            ExtraSeats().set(self.team, 1)

    def test_should_not_sell_seats_without_a_plan(self) -> None:
        Subscription.objects.filter(organization=self.team).update(plan_slug='')

        with self.assertRaises(ExtraSeatsRefused):
            ExtraSeats().set(self.team, 1)

    def test_should_not_count_seats_still_waiting_on_payment(self) -> None:
        FakePaymentProvider.next_change = SubscriptionChange(applied=False, payment_url='https://pay.test/in_1')

        change = ExtraSeats().set(self.team, 2, PayWhen.NOW)

        self.assertEqual(change.payment_url, 'https://pay.test/in_1')
        self.assertEqual((SeatUsage().included(self.team), bundle(self.team)), (self.included, self.base))

    def test_should_take_the_seat_count_from_the_vendor_subscription(self) -> None:
        subscription = {
            'id': 'sub_1', 'status': 'active', 'metadata': {'org_id': str(self.team.pk), 'plan_slug': 'school_starter'},
            'items': {'data': [
                {'id': 'si_plan', 'quantity': 1, 'price': {'id': 'price_plan', 'metadata': {'kind': 'plan'}}},
                {'id': 'si_seats', 'quantity': 3, 'price': {'id': 'price_seat', 'metadata': {'kind': 'extra_seat'}}},
            ]},
        }
        event = NormalizedEvent(
            provider='fake', external_event_id='evt_1', event_type='customer.subscription.updated',
            kind='subscription_updated', subject_ref=None, payload={'data': {'object': subscription}},
        )

        SubscriptionSyncService().sync_from_provider_event(event)

        self.assertEqual(Subscription.objects.get(organization=self.team).extra_seats, 3)


class ExtraTrialsTests(TestCase):
    def setUp(self) -> None:
        use_fake_provider(self)
        self.hiring = paid(make_workspace(OrganizationKind.HIRING), 'hiring_starter')

    def test_should_send_the_buyer_to_pay_for_the_trials(self) -> None:
        url = ExtraTrials().checkout(self.hiring, 2, success_url='https://x/ok', cancel_url='https://x/no')

        self.assertTrue(url.startswith(FakePaymentProvider.CHECKOUT_BASE))
        method, details = FakePaymentProvider.journal[-1]
        self.assertEqual((method, details['quantity'], details['total_usd_cents']), ('extra_trials_session', 2, 2 * 400))

    def test_should_add_paid_trials_and_their_credits_to_this_month_once(self) -> None:
        ExtraTrials().record(trials_paid(self.hiring, 'cs_1', 2))
        ExtraTrials().record(trials_paid(self.hiring, 'cs_1', 2))

        self.assertEqual(ExtraTrialPurchase.objects.count(), 1)
        self.assertEqual(SeatUsage().included(self.hiring), 12)
        self.assertEqual(bundle(self.hiring), 6_000 + 2 * 600)

    def test_should_not_add_trials_to_a_subscription(self) -> None:
        with self.assertRaises(ExtraSeatsRefused):
            ExtraSeats().set(self.hiring, 2)


class ExtraSeatsViewTests(APITestCase):
    def test_should_let_the_owner_add_seats(self) -> None:
        use_fake_provider(self)
        school = paid(make_workspace(OrganizationKind.SCHOOL), 'school_starter')
        self.client.force_authenticate(school.created_by)

        response = self.client.post(
            '/api/billing/extra-seats/', {'subject_kind': 'organization', 'subject_id': str(school.pk), 'quantity': 4},
            format='json',
        )

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json(), {'applied': True, 'payment_url': '', 'trials_payment_url': ''})
        self.assertEqual(Subscription.objects.get(organization=school).extra_seats, 4)

    def test_should_quote_the_seats_before_saving(self) -> None:
        use_fake_provider(self)
        school = paid(make_workspace(OrganizationKind.SCHOOL), 'school_starter')
        self.client.force_authenticate(school.created_by)

        response = self.client.post(
            '/api/billing/extra-seats/preview/', {'subject_kind': 'organization', 'subject_id': str(school.pk), 'quantity': 4},
            format='json',
        )

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()['prorated_amount_cents'], 0)
        self.assertEqual(Subscription.objects.get(organization=school).extra_seats, 0)


class LapsedSubscriptionTests(TestCase):
    """An expired or canceled subscription gives nothing of its plan."""

    def setUp(self) -> None:
        self.school = paid(make_workspace(OrganizationKind.SCHOOL), 'school_pro')
        Subscription.objects.filter(organization=self.school).update(status='expired')
        self.subject = BillingSubjectService().for_organization(self.school)

    def test_should_take_no_discount_off_top_ups(self) -> None:
        from apps.billing.services import TopupQuoteService

        self.assertEqual(TopupQuoteService().discount_percent(self.subject), 0)
        self.assertEqual(TopupQuoteService().discount_plan_name(self.subject), '')

    def test_should_include_no_credits_this_month(self) -> None:
        self.assertEqual(bundle(self.school), 0)

    def test_should_hold_no_seats(self) -> None:
        self.assertEqual(SeatUsage().included(self.school), 0)

    def test_should_keep_its_benefits_while_past_due(self) -> None:
        from apps.billing.services import TopupQuoteService

        Subscription.objects.filter(organization=self.school).update(status='past_due')
        subject = BillingSubjectService().for_organization(self.school)

        self.assertEqual(bundle(self.school), get_plan('school_pro').monthly_credits)
        self.assertEqual(SeatUsage().included(self.school), get_plan('school_pro').included_seats)
