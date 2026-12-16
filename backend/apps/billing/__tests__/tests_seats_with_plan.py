"""Extra seats chosen with a plan: on the subscription at checkout or on a
plan switch, or, for a hiring workspace, trials paid once beside it."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_workspace, on_plan

from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.models import ExtraTrialPurchase, Subscription
from apps.billing.providers.base import NormalizedEvent, SubjectRef
from apps.billing.providers.fake import FakePaymentProvider
from apps.billing.services import CheckoutService, PlanChangeService, SeatUsage
from apps.billing.services.webhooks.handlers.checkout_completed_subscription_handler import CheckoutCompletedSubscriptionHandler
from apps.billing.__tests__.factories import subject_of


def use_fake_provider(test) -> None:
    FakePaymentProvider.reset()
    fake_on = override_settings(BILLING_FAKE_PROVIDER=True)
    fake_on.enable()
    test.addCleanup(fake_on.disable)
    for target in (
        'apps.billing.services.checkout.checkout_service.default_provider',
        'apps.billing.providers.registry.get_provider',
    ):
        patcher = mock.patch(target, return_value=FakePaymentProvider())
        patcher.start()
        test.addCleanup(patcher.stop)


def checkout(workspace, plan_slug: str, extra_seats: int) -> dict:
    CheckoutService().create_subscription_session(
        subject=subject_of(workspace), plan_slug=plan_slug, interval='monthly',
        success_url='https://x/ok', cancel_url='https://x/no', extra_seats=extra_seats,
    )
    return FakePaymentProvider.journal[-1][1]


class CheckoutWithSeatsTests(TestCase):
    def setUp(self) -> None:
        use_fake_provider(self)

    def test_should_put_extra_learners_on_the_subscription(self) -> None:
        sent = checkout(make_workspace(OrganizationKind.SCHOOL), 'school_starter', 4)

        self.assertEqual((sent['extra_seats'], sent['extra_trials']), (4, 0))

    def test_should_charge_extra_trials_once_beside_the_plan(self) -> None:
        sent = checkout(make_workspace(OrganizationKind.HIRING), 'hiring_starter', 3)

        self.assertEqual(
            (sent['extra_seats'], sent['extra_trials'], sent['extra_trials_usd_cents']), (0, 3, 3 * 400),
        )

    def test_should_refuse_more_seats_than_can_be_added_at_once(self) -> None:
        with self.assertRaises(ExtraSeatsRefused):
            checkout(make_workspace(OrganizationKind.HIRING), 'hiring_starter', 101)


class SwitchWithSeatsTests(TestCase):
    def setUp(self) -> None:
        use_fake_provider(self)

    def paid(self, kind: str, slug: str):
        workspace = on_plan(make_workspace(kind), slug)
        Subscription.objects.filter(organization=workspace).update(provider='fake', provider_subscription_id='sub_1')
        return workspace

    def test_should_move_the_chosen_seats_to_the_new_plan(self) -> None:
        team = self.paid(OrganizationKind.SCHOOL, 'school_starter')

        PlanChangeService().change(subject=subject_of(team), plan_slug='school_pro', interval='monthly', extra_seats=3)

        self.assertEqual(FakePaymentProvider.journal[-1], (
            'apply_subscription_change', {'plan_slug': 'school_pro', 'interval': 'monthly', 'extra_seats': 3},
        ))

    def test_should_keep_the_seats_when_none_are_chosen(self) -> None:
        team = self.paid(OrganizationKind.SCHOOL, 'school_starter')

        PlanChangeService().change(subject=subject_of(team), plan_slug='school_pro', interval='monthly')

        self.assertIsNone(FakePaymentProvider.journal[-1][1]['extra_seats'])

    def test_should_send_the_buyer_to_pay_for_trials_once_the_plan_applies(self) -> None:
        hiring = self.paid(OrganizationKind.HIRING, 'hiring_starter')

        change = PlanChangeService().change(
            subject=subject_of(hiring), plan_slug='hiring_pro', interval='monthly', extra_seats=2,
            success_url='https://x/ok', cancel_url='https://x/no',
        )

        self.assertTrue(change.trials_payment_url.startswith(FakePaymentProvider.CHECKOUT_BASE))
        self.assertIsNone(FakePaymentProvider.journal[0][1]['extra_seats'])
        self.assertEqual(FakePaymentProvider.journal[-1][0], 'extra_trials_session')


class TrialsBoughtWithPlanTests(TestCase):
    def setUp(self) -> None:
        use_fake_provider(self)
        self.hiring = on_plan(make_workspace(OrganizationKind.HIRING), 'hiring_starter')

    def completed(self, *, payment_status: str = 'paid') -> NormalizedEvent:
        return NormalizedEvent(
            provider='fake', kind='checkout_completed_subscription', external_event_id='evt_1',
            event_type='checkout.session.completed', subject_ref=SubjectRef(kind='organization', id=str(self.hiring.pk)),
            payload={'data': {'object': {
                'id': 'cs_1', 'subscription': 'sub_1', 'payment_status': payment_status,
                'metadata': {'extra_trials': '2'},
            }}},
        )

    def test_should_add_the_trials_and_their_credits_once(self) -> None:
        CheckoutCompletedSubscriptionHandler().handle(self.completed())
        CheckoutCompletedSubscriptionHandler().handle(self.completed())

        purchase = ExtraTrialPurchase.objects.get()
        self.assertEqual((purchase.quantity, purchase.amount_paid_cents), (2, 2 * 400))
        self.assertEqual(SeatUsage().included(self.hiring), 12)

    def test_should_wait_for_an_unpaid_checkout(self) -> None:
        CheckoutCompletedSubscriptionHandler().handle(self.completed(payment_status='unpaid'))

        self.assertFalse(ExtraTrialPurchase.objects.exists())
