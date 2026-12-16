"""Bringing a database's listed plans in line with the catalogue in code."""

from __future__ import annotations

from django.test import TestCase

from apps.billing.models import Plan, PlanPrice
from apps.billing.plans import get_plan
from apps.billing.services.plans.plan_catalog_apply import PlanCatalogApply


class PlanCatalogApplyTests(TestCase):
    def test_should_have_nothing_to_do_on_a_fresh_catalogue(self) -> None:
        self.assertEqual(PlanCatalogApply().changes(), [])

    def test_should_put_a_drifted_listed_plan_back(self) -> None:
        Plan.objects.filter(slug='max').update(monthly_credits=7_000, topup_discount_percent=0)

        [change] = PlanCatalogApply().apply()

        self.assertEqual((change.slug, change.action), ('max', 'update'))
        self.assertEqual(change.fields['monthly_credits'], (7_000, 7_500))
        plan = get_plan('max')
        self.assertEqual((plan.monthly_credits, plan.topup_discount_percent), (7_500, 10))

    def test_should_create_a_listed_plan_that_is_missing(self) -> None:
        Plan.objects.filter(slug='hiring_pro').delete()

        [change] = PlanCatalogApply().apply()

        self.assertEqual((change.slug, change.action), ('hiring_pro', 'create'))
        self.assertEqual(get_plan('hiring_pro').monthly_credits, 30_000)
        self.assertEqual(PlanPrice.objects.get(plan__slug='hiring_pro', kind='plan', interval='month').amount_minor, 18_750)

    def test_should_leave_trials_as_staff_have_them(self) -> None:
        Plan.objects.filter(slug='trial').update(monthly_credits=1)

        self.assertEqual(PlanCatalogApply().apply(), [])
        self.assertEqual(get_plan('trial').monthly_credits, 1)
