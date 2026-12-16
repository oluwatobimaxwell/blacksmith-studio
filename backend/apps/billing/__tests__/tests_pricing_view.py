"""`GET /api/billing/pricing/` — public payload that powers the marketing
page. Asserts the response shape, the catalog coverage, and that the
marketing copy contract holds (one entry per non-trial plan slug)."""

from __future__ import annotations

from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIRequestFactory

from apps.billing.plans import PLAN_MARKETING, PlanCatalog, get_plan
from apps.billing.views import PublicPricingView


class PublicPricingViewTests(TestCase):
    def setUp(self) -> None:
        self.factory = APIRequestFactory()
        self.view = PublicPricingView.as_view()

    def _get(self):
        url = reverse('billing-pricing')
        request = self.factory.get(url)
        return self.view(request)

    @override_settings(STRIPE_API_KEY='sk_test_x', PAYSTACK_SECRET_KEY='sk_test_x', PAYSTACK_SUBSCRIPTIONS_ENABLED=True)
    def test_should_list_who_can_take_a_plan(self) -> None:
        providers = self._get().data['providers']

        self.assertEqual(
            [(p['slug'], p['charge_currency']) for p in providers], [('stripe', 'USD'), ('paystack', 'NGN')],
        )

    @override_settings(STRIPE_API_KEY='sk_test_x', PAYSTACK_SECRET_KEY='sk_test_x', PAYSTACK_SUBSCRIPTIONS_ENABLED=False)
    def test_should_leave_out_paystack_while_its_plans_are_off(self) -> None:
        self.assertEqual([p['slug'] for p in self._get().data['providers']], ['stripe'])

    def test_responds_200(self) -> None:
        response = self._get()
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_returns_only_listed_plans(self) -> None:
        # Pro is is_listed=False — should not appear; it routes
        # through "Contact sales" on the marketing surface instead.
        response = self._get()
        slugs = {p['slug'] for p in response.data['plans']}
        listed = {s for s, p in PlanCatalog.all().items() if p.is_listed}
        self.assertEqual(slugs, listed)
        self.assertNotIn('pro', slugs)

    def test_should_compare_only_what_differs_between_plans(self) -> None:
        response = self._get()
        labels = [row['label'] for section in response.data['compare_sections'] for row in section['rows']]
        self.assertEqual(labels, [
            'Included in the price',
            'AI credits each month',
            'Discount when you buy more credits',
            'What each preview runs',
            'Size of each preview',
            'Previews running at the same time',
        ])
        rows = {row['label']: row['values'] for section in response.data['compare_sections'] for row in section['rows']}
        self.assertEqual(rows['What each preview runs']['school_pro'], 'PostgreSQL, a backend server, a frontend server and Redis')
        self.assertEqual(rows['What each preview runs']['lite'], 'PostgreSQL, a backend server and a frontend server')
        self.assertEqual([section['key'] for section in response.data['compare_sections']], ['seats', 'credits', 'previews'])
        self.assertNotIn('faqs', response.data)

    def test_should_give_personal_and_school_plans_their_trials(self) -> None:
        from apps.billing.models import TrialSettings

        TrialSettings.for_kind('personal')
        TrialSettings.objects.filter(kind='personal').update(length_days=7)
        plans_by_slug = {p['slug']: p for p in self._get().data['plans']}
        self.assertEqual(plans_by_slug['plus']['trial_days'], 7)
        self.assertEqual(plans_by_slug['school_pro']['trial_days'], 30)
        self.assertEqual(plans_by_slug['hiring_pro']['trial_days'], 0)

    def test_plus_is_highlighted(self) -> None:
        response = self._get()
        plans_by_slug = {p['slug']: p for p in response.data['plans']}
        # Plus is the "target persona" tier (and the default new-signup
        # trial tier) — so the pricing card highlights it.
        self.assertTrue(plans_by_slug['plus']['highlight'])
        self.assertFalse(plans_by_slug['lite']['highlight'])
        self.assertFalse(plans_by_slug['max']['highlight'])

    def test_each_listed_plan_has_marketing_copy(self) -> None:
        response = self._get()
        for plan in response.data['plans']:
            self.assertIn(plan['slug'], PLAN_MARKETING)
            self.assertTrue(plan['tagline'])

    def test_response_carries_what_tells_plans_apart(self) -> None:
        """The in-product plans page renders the numbers ("7,000 credits",
        a preview size) alongside the marketing copy, from one fetch."""
        response = self._get()
        plans_by_slug = {p['slug']: p for p in response.data['plans']}
        plus = plans_by_slug['plus']
        self.assertEqual(plus['workspace_kind'], 'personal')
        self.assertEqual(plus['monthly_credits'], 3_600)
        self.assertEqual(plus['topup_discount_percent'], 5)
        self.assertEqual(plus['topup_credit_price_usd_micros'], 4_750)
        self.assertIsNone(plus['included_seats'])
        max_plan = plans_by_slug['max']
        self.assertEqual(max_plan['preview_size']['slug'], 'medium')
        self.assertEqual(max_plan['max_live_previews'], 3)
        school_pro = plans_by_slug['school_pro']
        self.assertEqual(school_pro['workspace_kind'], 'school')
        plan = get_plan('school_pro')
        self.assertEqual(
            (school_pro['included_seats'], school_pro['extra_seat_price_usd_cents'], school_pro['extra_seat_credits']),
            (plan.included_seats, plan.extra_seat_price_usd_cents, plan.extra_seat_credits),
        )

    def test_endpoint_is_unauthenticated(self) -> None:
        """A public visitor must be able to read pricing without any
        Authorization header — guards against accidentally promoting the
        view to IsAuthenticated."""
        response = self._get()
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class MarketingCopyConsistencyTests(TestCase):
    def test_marketing_copy_keyed_for_every_listed_plan(self) -> None:
        # Pro is is_listed=False and intentionally absent from marketing
        # copy — users who need it hit "Contact sales" on the pricing
        # page. Every listed slug must have copy.
        listed_slugs = {s for s, p in PlanCatalog.all().items() if p.is_listed}
        self.assertEqual(set(PLAN_MARKETING.keys()), listed_slugs)

    def test_at_least_one_plan_is_highlighted(self) -> None:
        highlighted = [m for m in PLAN_MARKETING.values() if m.highlight]
        self.assertGreaterEqual(len(highlighted), 1)


class CurrenciesViewTests(TestCase):
    @override_settings(NGN_PER_USD=1400)
    def test_should_publish_every_currency_with_its_rate(self) -> None:
        response = self.client.get('/api/billing/currencies/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['catalog'], 'USD')
        naira = next(c for c in response.json()['currencies'] if c['code'] == 'NGN')
        self.assertEqual((naira['symbol'], naira['label'], naira['per_usd']), ('₦', 'naira', 1400.0))
        self.assertEqual(naira['time_zones'], ['Africa/Lagos'])

    def test_should_leave_a_display_only_currency_without_a_rate(self) -> None:
        response = self.client.get('/api/billing/currencies/')

        pound = next(c for c in response.json()['currencies'] if c['code'] == 'GBP')
        self.assertIsNone(pound['per_usd'])
