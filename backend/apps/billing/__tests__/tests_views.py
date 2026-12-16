"""View tests — auth, scoping, payload shape, 402 contract."""

from __future__ import annotations

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.organizations.services import OrganizationService

from apps.billing.services import (
    BillingSubjectService,
    SubscriptionProvisioner,
)
from apps.billing.exceptions import QuotaExceeded
from apps.billing.__tests__.factories import (
    make_subject,  # noqa: F401  — re-exported for downstream tests
    make_user,
    upgrade_subject_to_plan,
)


class PlanCatalogViewTests(APITestCase):
    def test_should_require_authentication(self) -> None:
        response = self.client.get('/api/billing/plans/')
        self.assertEqual(response.status_code, 401)

    def test_should_return_only_listed_plans(self) -> None:
        # Pro is is_listed=False — should not appear in the response;
        # users who need it route through "Contact sales" on the
        # marketing surface instead.
        user = make_user()
        self.client.force_authenticate(user)
        response = self.client.get('/api/billing/plans/')
        self.assertEqual(response.status_code, 200)
        slugs = {p['slug'] for p in response.json()}
        self.assertEqual(slugs, {
            'personal_free', 'lite', 'plus', 'max', 'team_plus', 'team_max',
            'school_starter', 'school_pro', 'school_campus', 'hiring_free', 'hiring_starter', 'hiring_pro', 'hiring_scale',
        })


class UserSubscriptionViewTests(APITestCase):
    def test_should_return_current_users_subscription(self) -> None:
        user = make_user()
        # Signal provisions a trial subscription on user create
        # so the user can build immediately without a plan picker.
        self.client.force_authenticate(user)
        response = self.client.get('/api/billing/subscription/')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body['plan_slug'], 'trial')
        self.assertEqual(body['status'], 'trialing')
        self.assertFalse(body['past_due'])
        # Provider customer/sub ids are NOT exposed.
        self.assertNotIn('provider_customer_id', body)

    @override_settings(BILLING_MODE='credit')
    def test_should_surface_billing_mode_from_settings(self) -> None:
        user = make_user()
        self.client.force_authenticate(user)
        response = self.client.get('/api/billing/subscription/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['billing_mode'], 'credit')

    @override_settings(BILLING_MODE='plan')
    def test_should_default_billing_mode_to_plan(self) -> None:
        user = make_user()
        self.client.force_authenticate(user)
        response = self.client.get('/api/billing/subscription/')
        self.assertEqual(response.json()['billing_mode'], 'plan')


class UserCreditsViewTests(APITestCase):
    def test_should_render_two_bucket_summary(self) -> None:
        from apps.billing.plans import get_plan
        plan = get_plan('trial')
        user = make_user()
        self.client.force_authenticate(user)
        response = self.client.get('/api/billing/credits/')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(
            body['included_remaining_month'], plan.monthly_credits,
        )
        # A trial plan isn't listed for sale; its allowance is still sent.
        self.assertEqual(body['included_month'], plan.monthly_credits)
        self.assertEqual(body['purchased_balance'], 0)
        # v2 dropped daily caps — should not be in the response.
        self.assertNotIn('included_remaining_today', body)


class AcademyEndpointsAccessTests(APITestCase):
    def test_non_manager_cannot_read_academy_subscription(self) -> None:
        owner = make_user(email='owner@x.io')
        outsider = make_user(email='outsider@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        SubscriptionProvisioner().ensure_subscription_shell(
            BillingSubjectService().for_organization(org),
        )
        self.client.force_authenticate(outsider)
        response = self.client.get(f'/api/billing/academy/{org.id}/subscription/')
        self.assertEqual(response.status_code, 403)

    def test_owner_can_read_academy_subscription(self) -> None:
        owner = make_user(email='owner@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        SubscriptionProvisioner().ensure_subscription_shell(
            BillingSubjectService().for_organization(org),
        )
        self.client.force_authenticate(owner)
        response = self.client.get(f'/api/billing/academy/{org.id}/subscription/')
        self.assertEqual(response.status_code, 200)


@override_settings(BILLING_ENABLED=True)
class QuotaExceededExceptionHandlerTests(APITestCase):
    """The QuotaExceeded → 402 contract is the shape the FE callout
    reads. Verify it end-to-end with a synthetic view stub via the
    project create path's enforcement (deferred to PR-1.2). For
    Phase 1, exercise the exception handler directly via a hand-rolled
    view shim."""

    def test_handler_renders_402_with_structured_payload(self) -> None:
        from unittest import mock

        user = make_user()
        self.client.force_authenticate(user)
        subject = BillingSubjectService().for_user_subject(user)
        upgrade_subject_to_plan(subject, 'lite')

        with mock.patch(
            'apps.billing.views.credits._credits_summary',
            side_effect=QuotaExceeded(type('R', (), {
                'allowed': False, 'metric': 'projects',
                'current': 1, 'limit': 1, 'plan_slug': 'lite',
                'suggested_plan_slug': 'plus', 'has_topup_option': False,
                'organization': None,
            })()),
        ):
            response = self.client.get('/api/billing/credits/')

        self.assertEqual(response.status_code, 402)
        body = response.json()
        self.assertEqual(body['code'], 'quota_exceeded')
        self.assertEqual(body['metric'], 'projects')
        self.assertEqual(body['current'], 1)
        self.assertEqual(body['limit'], 1)
        self.assertEqual(body['plan_slug'], 'lite')
        self.assertEqual(body['suggested_plan_slug'], 'plus')
        self.assertFalse(body['has_topup_option'])
        # The reader is told what would move the limit, not just that
        # they hit it.
        self.assertIn('resolution', body)
        self.assertIn(body['resolution']['action'], ('upgrade_plan', 'top_up'))


class NewUserSignalTests(APITestCase):
    """The Trial sub should auto-provision via post_save signal.
    Post-unification the row lives on the user's personal org."""

    def test_new_user_has_subscription_after_creation(self) -> None:
        from apps.organizations.services import DefaultOrganizationService

        from apps.billing.models import CreditWallet, Subscription
        user = make_user(email='fresh@x.io')
        personal = DefaultOrganizationService.ensure_for(user)
        self.assertTrue(
            Subscription.objects.filter(organization=personal).exists(),
        )
        self.assertTrue(
            CreditWallet.objects.filter(organization=personal).exists(),
        )

    def test_new_user_does_not_get_grandfather_window(self) -> None:
        # Grandfathering only makes sense for backfilled subjects that
        # pre-date the current plan limits — a fresh signup should be
        # subject to Trial's caps from day one.
        from apps.organizations.services import DefaultOrganizationService

        from apps.billing.models import Subscription
        user = make_user(email='freshest@x.io')
        personal = DefaultOrganizationService.ensure_for(user)
        sub = Subscription.objects.get(organization=personal)
        self.assertIsNone(sub.grandfathered_until)


class SubscriptionProvisionerTests(APITestCase):
    def test_grandfather_flag_sets_window(self) -> None:
        from apps.organizations.services import DefaultOrganizationService

        user = make_user(email='backfilled@x.io')
        personal = DefaultOrganizationService.ensure_for(user)
        # Wipe what the signal provisioned so we can re-provision with
        # the grandfather flag (simulating what the data migration does).
        from apps.billing.models import Subscription
        Subscription.objects.filter(organization=personal).delete()
        SubscriptionProvisioner().ensure_subscription_shell(
            BillingSubjectService().for_user_subject(user),
            grandfather=True,
        )
        sub = Subscription.objects.get(organization=personal)
        self.assertIsNotNone(sub.grandfathered_until)
