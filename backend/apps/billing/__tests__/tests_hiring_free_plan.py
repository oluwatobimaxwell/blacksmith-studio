"""Hiring Free: where a hiring workspace starts and comes back to. It is
never bought, gives its credits each month with no vendor subscription,
and a paid plan that ends falls back to it."""

from __future__ import annotations

from django.test import TestCase

from apps.organizations.services import OrganizationService

from apps.billing.exceptions import FreePlanNotForSale
from apps.billing.plans import get_plan
from apps.billing.providers.base import NormalizedEvent, SubjectRef
from apps.billing.services import BillingSubjectService, CheckoutService, PlanChangeService, SubscriptionSyncService
from apps.billing.services.credits.monthly_bundle import MonthlyBundle
from apps.billing.__tests__.factories import make_user


class HiringFreePlanTests(TestCase):
    def setUp(self) -> None:
        owner = make_user(email='owner@hire.io')
        workspace = OrganizationService().create_workspace(owner=owner, kind='hiring', name='Hire', billing_email=owner.email)
        self.subject = BillingSubjectService().for_organization(workspace)

    def test_should_give_its_credits_with_no_vendor_subscription(self) -> None:
        self.assertEqual(MonthlyBundle.credits(self.subject, get_plan('hiring_free')), 500)

    def test_should_not_sell_the_free_plan(self) -> None:
        with self.assertRaises(FreePlanNotForSale):
            CheckoutService().create_subscription_session(
                subject=self.subject, plan_slug='hiring_free', interval='monthly', success_url='', cancel_url='',
            )
        with self.assertRaises(FreePlanNotForSale):
            PlanChangeService().change(subject=self.subject, plan_slug='hiring_free', interval='monthly')

    def test_should_fall_back_to_free_when_a_paid_plan_ends(self) -> None:
        event = NormalizedEvent(
            provider='stripe',
            external_event_id='evt_hiring_ended',
            event_type='customer.subscription.deleted',
            kind='subscription_updated',
            subject_ref=SubjectRef(kind='organization', id=str(self.subject.organization.pk)),
            payload={'data': {'object': {
                'id': 'sub_hiring', 'status': 'canceled', 'customer': 'cus_hire',
                'current_period_start': 1717718400, 'current_period_end': 1720310400,
                'cancel_at_period_end': False, 'trial_end': None,
                'items': {'data': [{'price': {'id': 'price_x'}}]},
                'metadata': {'plan_slug': 'hiring_starter'},
            }}},
        )

        SubscriptionSyncService().sync_from_provider_event(event)

        sub = self.subject.subscription
        sub.refresh_from_db()
        self.assertEqual(
            (sub.plan_slug, sub.status, sub.provider_subscription_id, sub.current_period_end),
            ('hiring_free', 'active', '', None),
        )
        self.assertEqual(sub.provider_customer_id, 'cus_hire')
