"""`BillingDefaultsService` — starter low-balance alert + credit budgets
seeded for a newly-created organization. Idempotent + non-destructive."""

from __future__ import annotations

from django.test import TestCase

from apps.billing.defaults import SEEDED_BUDGETS
from apps.billing.plans.catalogue import SEAT_PRICING
from apps.billing.models import CreditBudget, CreditWallet
from apps.billing.services import BillingDefaultsService
from apps.billing.__tests__.factories import make_academy_subject, make_user


class BillingDefaultsServiceTests(TestCase):
    def setUp(self) -> None:
        # `make_academy_subject` → `create_academy` provisions the wallet
        # but does NOT seed defaults (that's the view's job), so the org
        # starts blank: threshold 0, no budgets.
        self.subject = make_academy_subject(owner=make_user(email='seed@a.io'))
        self.org = self.subject.organization

    def test_should_seed_threshold_and_budgets(self) -> None:
        BillingDefaultsService().seed_for_organization(
            self.org, created_by=self.org.created_by,
        )
        wallet = CreditWallet.objects.get(organization=self.org)
        self.assertEqual(wallet.low_balance_threshold, 500)

        budgets = CreditBudget.objects.filter(organization=self.org)
        self.assertEqual(budgets.count(), len(SEEDED_BUDGETS))
        self.assertSetEqual(
            {b.scope for b in budgets}, {'all_members', 'all_projects'},
        )
        # Members get both a daily pacing cap and a monthly ceiling.
        self.assertSetEqual(
            {b.period_kind for b in budgets if b.scope == 'all_members'},
            {'day', 'month'},
        )
        self.assertTrue(all(b.is_active for b in budgets))

    def test_should_give_each_learner_a_seats_credits_a_month(self) -> None:
        BillingDefaultsService().seed_for_organization(self.org)

        member_month = CreditBudget.objects.get(organization=self.org, scope='all_members', period_kind='month')
        self.assertEqual(member_month.limit, SEAT_PRICING['school'].credits_per_seat)

    def test_should_let_a_trial_run_hot_without_a_daily_pace(self) -> None:
        from apps.organizations.__tests__.factories import make_workspace

        hiring = make_workspace('hiring', owner=make_user(email='hire@a.io'))
        CreditBudget.objects.filter(organization=hiring).delete()

        BillingDefaultsService().seed_for_organization(hiring)

        members = CreditBudget.objects.filter(organization=hiring, scope='all_members')
        self.assertEqual([(b.period_kind, b.limit) for b in members], [('month', SEAT_PRICING['hiring'].credits_per_seat)])

    def test_should_be_idempotent(self) -> None:
        svc = BillingDefaultsService()
        svc.seed_for_organization(self.org)
        svc.seed_for_organization(self.org)
        self.assertEqual(
            CreditBudget.objects.filter(organization=self.org).count(),
            len(SEEDED_BUDGETS),
        )

    def test_should_not_clobber_existing_config(self) -> None:
        wallet = CreditWallet.objects.get(organization=self.org)
        wallet.low_balance_threshold = 100
        wallet.save(update_fields=['low_balance_threshold'])
        CreditBudget.objects.create(
            organization=self.org, scope='org', period_kind='month', limit=999,
        )

        BillingDefaultsService().seed_for_organization(self.org)

        wallet.refresh_from_db()
        self.assertEqual(wallet.low_balance_threshold, 100)  # kept
        # Existing budget set left as-is — not seeded on top.
        self.assertEqual(
            CreditBudget.objects.filter(organization=self.org).count(), 1,
        )


class OrgCreateSeedsDefaultsTests(TestCase):
    """The org-create endpoint seeds the defaults end-to-end."""

    def test_post_should_seed_defaults(self) -> None:
        from rest_framework.test import APIClient

        user = make_user(email='founder@a.io')
        client = APIClient()
        client.force_authenticate(user)
        resp = client.post(
            '/api/organizations/',
            {'kind': 'team', 'name': 'Agba Bookings', 'billing_email': 'billing@a.io'},
        )
        self.assertEqual(resp.status_code, 201)
        org_id = resp.json()['id']
        self.assertEqual(
            CreditBudget.objects.filter(organization_id=org_id).count(),
            len(SEEDED_BUDGETS),
        )
        self.assertEqual(
            CreditWallet.objects.get(organization_id=org_id).low_balance_threshold,
            500,
        )
