"""A workspace is offered, and may buy, only plans of its kind."""

from __future__ import annotations

from django.test import TestCase, override_settings
from rest_framework.test import APITestCase

from apps.billing.exceptions import PlanNotForWorkspace
from apps.billing.services import CheckoutService
from apps.billing.__tests__.factories import make_academy_subject, make_subject, make_user


@override_settings(DEFAULT_PAYMENT_PROVIDER='stripe', STRIPE_API_KEY='sk_test_x')
class PlanKindTests(TestCase):
    def test_should_refuse_a_school_plan_on_a_personal_workspace(self) -> None:
        with self.assertRaises(PlanNotForWorkspace):
            CheckoutService().create_subscription_session(
                subject=make_subject(), plan_slug='team_plus', interval='monthly', success_url='s', cancel_url='c',
            )

    def test_should_refuse_a_personal_plan_on_a_school_workspace(self) -> None:
        with self.assertRaises(PlanNotForWorkspace):
            CheckoutService().create_subscription_session(
                subject=make_academy_subject(), plan_slug='plus', interval='monthly', success_url='s', cancel_url='c',
            )


class PlanListByKindTests(APITestCase):
    def test_should_list_only_the_plans_for_a_kind(self) -> None:
        self.client.force_authenticate(make_user())

        slugs = {plan['slug'] for plan in self.client.get('/api/billing/plans/?kind=team').json()}

        self.assertEqual(slugs, {'team_plus', 'team_max'})
