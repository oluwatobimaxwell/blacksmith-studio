"""Plan catalog invariants — pin pricing decisions into compile-time guards.

Slugs: trial (unlisted, where a workspace starts) + lite / plus / max
(listed) + pro (unlisted) for individuals; a trial and two listed plans
for each of team, school and hiring. There is no free plan.
Every plan includes every feature; what tells them apart is credits,
the top-up discount, and previews.
"""

from __future__ import annotations

from itertools import pairwise

from django.test import TestCase

from utils.pricing import VOICE_CREDITS_PER_MINUTE

from apps.billing.plans import (
    CREDIT_COSTS,
    TOPUP,
    CreditAction,
    PlanCatalog,
    PlanDefinition,
    UnknownPlanSlug,
    credit_price_usd_micros,
    credits_for,
    get_plan,
    max_topup_discount_percent,
    topup_price_usd_cents,
)


class CatalogShape(TestCase):
    def test_fifteen_tiers_total(self) -> None:
        # Five personal (trial, free, lite, plus, max), two listed plans for
        # team, a trial and three for school, and free plus three for hiring.
        # A personal workspace trials, then goes free; a school trials, then
        # chooses a plan; a hiring one starts free; a team starts with no
        # plan, which is no plan row.
        self.assertEqual(len(PlanCatalog.all()), 15)

    def test_every_workspace_kind_has_listed_plans(self) -> None:
        listed = {plan.workspace_kind for plan in PlanCatalog.all().values() if plan.is_listed}
        self.assertEqual(listed, {'personal', 'team', 'school', 'hiring'})

    def test_all_individual_slugs_present(self) -> None:
        individual = {
            slug
            for slug, plan in PlanCatalog.all().items()
            if plan.workspace_kind == 'personal'
        }
        self.assertEqual(individual, {'trial', 'personal_free', 'lite', 'plus', 'max'})

    def test_all_organization_slugs_present(self) -> None:
        organization = {
            slug
            for slug, plan in PlanCatalog.all().items()
            if plan.workspace_kind != 'personal'
        }
        self.assertEqual(organization, {
            'team_plus', 'team_max', 'school_trial', 'school_starter', 'school_pro', 'school_campus',
            'hiring_free', 'hiring_starter', 'hiring_pro', 'hiring_scale',
        })

    def test_slug_matches_dict_key(self) -> None:
        for slug, plan in PlanCatalog.all().items():
            self.assertEqual(slug, plan.slug)
            self.assertIsInstance(plan, PlanDefinition)


class ListedVsUnlisted(TestCase):
    """Trials are unlisted; everything else self-serves."""

    def test_should_have_no_free_plan(self) -> None:
        self.assertFalse(PlanCatalog.exists('free'))

    def test_every_other_plan_is_listed(self) -> None:
        for slug in ('lite', 'plus', 'max', *('team_plus', 'team_max', 'school_starter', 'school_pro', 'hiring_starter', 'hiring_pro')):
            self.assertTrue(get_plan(slug).is_listed, msg=slug)


class TrialDesign(TestCase):
    def test_conversion_target_plan_is_highlighted_on_pricing_page(self) -> None:
        # Plus stays the marketing-highlighted target the pricing page
        # nudges Free trial users toward.
        from apps.billing.plans import PLAN_MARKETING
        self.assertTrue(PLAN_MARKETING['plus'].highlight)

    def test_should_highlight_the_middle_of_three_paid_plans(self) -> None:
        from apps.billing.plans import PLAN_MARKETING

        for kind in ('personal', 'school', 'hiring'):
            listed = sorted(
                (
                    plan for plan in PlanCatalog.all().values()
                    if plan.is_listed and plan.workspace_kind == kind and not plan.is_free
                ),
                key=lambda plan: plan.order,
            )
            with self.subTest(kind=kind):
                self.assertEqual(
                    [PLAN_MARKETING[plan.slug].highlight for plan in listed], [False, True, False],
                )


class PriceList(TestCase):
    """Every listed plan's figures, as the pricing tables produce them. A
    change to a table shows here as one diff to read and approve."""

    def test_should_price_every_listed_plan_as_its_table_says(self) -> None:
        expected = {
            # price, yearly a month, credits, top-up discount, seats, previews, extra seat, yearly extra seat, its credits
            'personal_free': (0, 0, 250, 0, None, 0, 0, 0, 0),
            'lite': (800, 680, 2_000, 0, None, 1, 0, 0, 0),
            'plus': (1_400, 1_190, 3_600, 5, None, 2, 0, 0, 0),
            'max': (2_900, 2_465, 7_500, 10, None, 3, 0, 0, 0),
            'team_plus': (10_200, 9_180, 18_000, 0, 6, 6, 1_700, 1_530, 3_000),
            'team_max': (25_125, 22_613, 45_000, 0, 15, 15, 1_675, 1_508, 3_000),
            'school_starter': (12_000, 10_800, 20_000, 0, 10, 10, 1_200, 1_080, 2_000),
            'school_pro': (57_500, 51_750, 100_000, 0, 50, 50, 1_150, 1_035, 2_000),
            'school_campus': (112_500, 101_250, 200_000, 0, 100, 100, 1_125, 1_013, 2_000),
            'hiring_free': (0, 0, 500, 0, 0, 0, 0, 0, 0),
            'hiring_starter': (4_000, 0, 6_000, 0, 10, 10, 400, 0, 600),
            'hiring_pro': (18_750, 0, 30_000, 0, 50, 50, 375, 0, 600),
            'hiring_scale': (35_000, 0, 60_000, 0, 100, 100, 350, 0, 600),
        }
        for slug, wanted in expected.items():
            plan = get_plan(slug)
            with self.subTest(slug=slug):
                self.assertEqual((
                    plan.price_usd_cents, plan.annual_price_usd_cents, plan.monthly_credits, plan.topup_discount_percent,
                    plan.included_seats, plan.max_live_previews, plan.extra_seat_price_usd_cents,
                    plan.annual_extra_seat_price_usd_cents, plan.extra_seat_credits,
                ), wanted)


class TierProgressionInvariants(TestCase):
    def test_individual_price_strictly_increases(self) -> None:
        slugs = ['lite', 'plus', 'max']
        prices = [get_plan(s).price_usd_cents for s in slugs]
        for lower, higher in pairwise(prices):
            self.assertLess(lower, higher)

    def test_individual_credit_bundle_strictly_increases(self) -> None:
        slugs = ['lite', 'plus', 'max']
        credits = [get_plan(s).monthly_credits for s in slugs]
        for lower, higher in pairwise(credits):
            self.assertLess(lower, higher)



class Previews(TestCase):
    def test_should_give_every_plan_a_preview_size(self) -> None:
        for slug, plan in PlanCatalog.all().items():
            self.assertIsNotNone(plan.preview_size, msg=slug)

    def test_should_size_max_above_lite(self) -> None:
        self.assertGreater(get_plan('max').preview_size.memory_mb, get_plan('lite').preview_size.memory_mb)


class TopupPricing(TestCase):
    """One standard top-up rate (see plans/topup.py), less each plan's
    discount."""

    def test_topup_has_one_standard_rate(self) -> None:
        self.assertEqual(TOPUP.credit_price_usd_micros, 5_000)   # $0.005/cr
        self.assertEqual(TOPUP.min_purchase_usd_cents, 500)      # $5 minimum

    def test_should_take_the_discount_off_the_rate(self) -> None:
        self.assertEqual(credit_price_usd_micros(20), 4_000)
        self.assertEqual(topup_price_usd_cents(1_000, 20), 400)

    def test_should_cap_a_discount_at_the_plans_own_credit_rate(self) -> None:
        # $9.50 for 2,000 credits is $0.00475 each, 5% under $0.005.
        self.assertEqual(max_topup_discount_percent(950, 2_000), 5)

    def test_should_never_take_more_than_ten_percent_off_top_ups(self) -> None:
        # Plus is $14 for 3,600 credits, 22% under the top-up rate.
        self.assertEqual(max_topup_discount_percent(1_400, 3_600), 10)
        self.assertEqual(max_topup_discount_percent(0, 500), 10)

class CreditCostSchedule(TestCase):
    def test_routine_chat_is_free(self) -> None:
        self.assertEqual(credits_for(CreditAction.CHAT_ROUTINE), 0)

    def test_voice_per_minute_tracks_the_single_source(self) -> None:
        # The schedule reads the one voice rate from pricing.py.
        self.assertEqual(
            credits_for(CreditAction.VOICE_PER_MINUTE), VOICE_CREDITS_PER_MINUTE,
        )

    def test_full_credit_schedule(self) -> None:
        self.assertEqual(CREDIT_COSTS, {
            CreditAction.CHAT_ROUTINE: 0,
            CreditAction.CHAT_WITH_TOOLS: 3,
            CreditAction.VOICE_PER_MINUTE: VOICE_CREDITS_PER_MINUTE,
            CreditAction.PROJECT_PLANNING: 50,
            CreditAction.SPRINT_PLAN: 30,
            CreditAction.GROWTH_REVIEW_DOC: 30,
            CreditAction.SPRINT_RETRO_DOC: 25,
            CreditAction.DOC_EMBEDDING_PER_10KB: 1,
            CreditAction.RAG_QUERY: 2,
        })


class LookupSemantics(TestCase):
    def test_get_plan_returns_the_definition(self) -> None:
        self.assertEqual(get_plan('plus').name, 'Plus')

    def test_get_plan_raises_for_unknown_slug(self) -> None:
        with self.assertRaises(UnknownPlanSlug):
            get_plan('mystery')
