"""The plan rows, as the rest of the app reads them."""

from __future__ import annotations

from django.test import TestCase, override_settings

from apps.billing.exceptions import PlanInUse
from apps.billing.models import Plan
from apps.billing.plans import PlanCatalog, UnknownPlanSlug, get_plan
from apps.billing.plans.default_plans import DefaultPlans
from apps.billing.__tests__.factories import make_subject, make_user, upgrade_subject_to_plan


class PlanCatalogTests(TestCase):
    def test_should_answer_get_plan_from_the_rows(self) -> None:
        Plan.objects.filter(slug='plus').update(topup_discount_percent=10, max_live_previews=7)

        plan = get_plan('plus')
        self.assertEqual((plan.topup_discount_percent, plan.max_live_previews), (10, 7))

    def test_should_treat_an_empty_live_preview_limit_as_unlimited(self) -> None:
        Plan.objects.filter(slug='team_plus').update(max_live_previews=None)

        self.assertIsNone(get_plan('team_plus').max_live_previews)

    def test_should_refuse_an_unknown_slug(self) -> None:
        with self.assertRaises(UnknownPlanSlug):
            get_plan('gold')

    def test_should_suggest_the_next_listed_plan_for_the_same_workspace_kind(self) -> None:
        expected = {
            'lite': 'plus', 'plus': 'max', 'max': None,
            'team_plus': 'team_max', 'team_max': None,
            'school_starter': 'school_pro', 'school_pro': 'school_campus', 'school_campus': None,
            'hiring_starter': 'hiring_pro', 'hiring_pro': 'hiring_scale', 'hiring_scale': None,
        }
        for slug, upgrade in expected.items():
            with self.subTest(slug=slug):
                self.assertEqual(PlanCatalog.upgrade_for(slug), upgrade)

    def test_should_follow_the_order_staff_set(self) -> None:
        Plan.objects.filter(slug='max').update(order=1)
        Plan.objects.filter(slug='lite').update(order=3)

        self.assertEqual(PlanCatalog.upgrade_for('max'), 'plus')


class PlanInUseTests(TestCase):
    def setUp(self) -> None:
        upgrade_subject_to_plan(make_subject(), 'plus')

    def test_should_refuse_to_delete_a_plan_in_use(self) -> None:
        with self.assertRaises(PlanInUse):
            Plan.objects.get(slug='plus').delete()

    def test_should_refuse_to_change_the_slug_of_a_plan_in_use(self) -> None:
        plan = Plan.objects.get(slug='plus')
        plan.slug = 'plus-2'

        with self.assertRaises(PlanInUse):
            plan.save()

    def test_should_delete_a_plan_nobody_is_on(self) -> None:
        Plan.objects.get(slug='hiring_pro').delete()

        self.assertFalse(PlanCatalog.exists('hiring_pro'))

    def test_should_refuse_a_subscription_naming_no_plan(self) -> None:
        with self.assertRaises(UnknownPlanSlug):
            upgrade_subject_to_plan(make_subject(make_user('other@example.com')), 'gold')


class DefaultPlansTests(TestCase):
    def test_should_fill_an_empty_catalog(self) -> None:
        Plan.objects.all().delete()

        self.assertTrue(DefaultPlans.ensure())

        self.assertEqual(
            set(PlanCatalog.all()),
            {
                'trial', 'school_trial',
                'personal_free', 'lite', 'plus', 'max', 'team_plus', 'team_max',
                'school_starter', 'school_pro', 'school_campus', 'hiring_free', 'hiring_starter', 'hiring_pro', 'hiring_scale',
            },
        )
        self.assertEqual(get_plan('max').preview_size.slug, 'medium')

    def test_should_leave_a_catalog_staff_have_edited_alone(self) -> None:
        Plan.objects.filter(slug='plus').update(name='Builder')

        self.assertFalse(DefaultPlans.ensure())

        self.assertEqual(get_plan('plus').name, 'Builder')


@override_settings(PLAN_CATALOG_CACHE_SECONDS=60)
class PlanCatalogCacheTests(TestCase):
    def setUp(self) -> None:
        PlanCatalog.clear()
        self.addCleanup(PlanCatalog.clear)

    def test_should_show_a_saved_edit_at_once(self) -> None:
        self.assertEqual(get_plan('max').name, 'Max')

        plan = Plan.objects.get(slug='max')
        plan.name = 'Builder'
        plan.save()

        self.assertEqual(get_plan('max').name, 'Builder')

    def test_should_drop_a_deleted_plan_at_once(self) -> None:
        self.assertTrue(PlanCatalog.exists('hiring_pro'))

        Plan.objects.get(slug='hiring_pro').delete()

        self.assertFalse(PlanCatalog.exists('hiring_pro'))
