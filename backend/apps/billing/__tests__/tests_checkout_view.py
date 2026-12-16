"""HTTP-layer tests for the checkout + cancel endpoints."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService

from apps.billing.services import BillingSubjectService, SubscriptionProvisioner
from apps.billing.__tests__._stripe_fixtures import mock_stripe
from apps.billing.__tests__.factories import make_user


@override_settings(
    DEFAULT_PAYMENT_PROVIDER='stripe',
    STRIPE_API_KEY='sk_test_x',
)
class CheckoutSessionViewUserScopeTests(APITestCase):
    def test_unauthenticated_returns_401(self) -> None:
        response = self.client.post('/api/billing/checkout-session/', {})
        self.assertEqual(response.status_code, 401)

    def test_user_can_create_own_checkout(self) -> None:
        user = make_user(email='upgrader@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_subscription_session',
            return_value='https://stripe.test/session',
        ) as create:
            response = self.client.post('/api/billing/checkout-session/', {
                'subject_kind': 'user',
                'plan_slug': 'max',
                'interval': 'monthly',
                'success_path': '/settings/plans?checkout=success',
                'cancel_path': '/settings/plans?checkout=cancel',
            }, format='json')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['url'], 'https://stripe.test/session')
        kwargs = create.call_args.kwargs
        self.assertEqual(kwargs['subject'].organization.created_by, user)
        self.assertEqual(kwargs['plan_slug'], 'max')
        self.assertEqual(kwargs['interval'], 'monthly')

    def _checkout_with(self, provider: str):
        self.client.force_authenticate(make_user(email=f'{provider}@x.io'))
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_subscription_session',
            return_value='https://checkout.paystack.com/s',
        ) as create:
            response = self.client.post('/api/billing/checkout-session/', {
                'subject_kind': 'user', 'plan_slug': 'max', 'interval': 'monthly', 'provider': provider,
                'success_path': '/settings/plans', 'cancel_path': '/settings/plans',
            }, format='json')
        return response, create

    @override_settings(PAYSTACK_SECRET_KEY='sk_test_x', PAYSTACK_SUBSCRIPTIONS_ENABLED=True)
    def test_should_check_out_with_the_provider_the_buyer_chose(self) -> None:
        response, create = self._checkout_with('paystack')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(create.call_args.kwargs['provider_slug'], 'paystack')

    @override_settings(PAYSTACK_SECRET_KEY='sk_test_x', PAYSTACK_SUBSCRIPTIONS_ENABLED=False)
    def test_should_refuse_a_provider_that_does_not_sell_plans(self) -> None:
        response, create = self._checkout_with('paystack')

        self.assertEqual(response.status_code, 400)
        self.assertIn('provider', response.json())
        create.assert_not_called()

    def test_should_say_the_plan_cannot_be_bought_when_the_vendor_has_no_price(self) -> None:
        self.client.force_authenticate(make_user(email='early@x.io'))
        with mock_stripe():
            response = self.client.post('/api/billing/checkout-session/', {
                'subject_kind': 'user', 'plan_slug': 'lite', 'interval': 'monthly',
                'success_path': '/x', 'cancel_path': '/y',
            }, format='json')

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()['detail'], "This plan can't be bought right now. Try again in a few minutes.")
        self.assertNotIn('stripe', response.json()['detail'])

    def test_invalid_plan_slug_returns_400(self) -> None:
        user = make_user(email='bad@x.io')
        self.client.force_authenticate(user)
        response = self.client.post('/api/billing/checkout-session/', {
            'subject_kind': 'user',
            'plan_slug': 'mystery',
            'interval': 'monthly',
            'success_path': '/x',
            'cancel_path': '/y',
        }, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('plan_slug', response.json())


@override_settings(DEFAULT_PAYMENT_PROVIDER='stripe', STRIPE_API_KEY='sk_test_x')
class CheckoutSessionViewAcademyScopeTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@academy.io')
        self.outsider = make_user(email='outsider@x.io')
        self.org = OrganizationService().create_academy(
            name='Academy', owner=self.owner, billing_email='b@academy.io',
        )
        SubscriptionProvisioner().ensure_subscription_shell(
            BillingSubjectService().for_organization(self.org),
        )

    def _payload(self) -> dict:
        return {
            'subject_kind': 'organization',
            'subject_id': str(self.org.pk),
            'plan_slug': 'team_plus',
            'interval': 'monthly',
            'success_path': '/x',
            'cancel_path': '/y',
        }

    def test_missing_subject_id_returns_400(self) -> None:
        self.client.force_authenticate(self.owner)
        payload = self._payload()
        payload.pop('subject_id')
        response = self.client.post('/api/billing/checkout-session/', payload, format='json')
        self.assertEqual(response.status_code, 400)

    def test_outsider_without_manager_role_returns_403(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.post(
            '/api/billing/checkout-session/', self._payload(), format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_instructor_role_cannot_upgrade_plan(self) -> None:
        # Instructors don't own billing — only Owner / Billing roles do.
        instructor = make_user(email='inst@academy.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        response = self.client.post(
            '/api/billing/checkout-session/', self._payload(), format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_owner_can_upgrade(self) -> None:
        self.client.force_authenticate(self.owner)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_subscription_session',
            return_value='https://stripe.test/academy',
        ) as create:
            response = self.client.post(
                '/api/billing/checkout-session/', self._payload(), format='json',
            )
        self.assertEqual(response.status_code, 200)
        kwargs = create.call_args.kwargs
        self.assertEqual(kwargs['subject'].organization, self.org)

    def test_admin_role_can_upgrade(self) -> None:
        """Admin is bundled with Owner across the app; billing is not
        the one place it is carved out (`can_manage_billing` allows
        owner, admin, and billing)."""
        admin = make_user(email='admin@academy.io')
        OrganizationManager.objects.create(
            organization=self.org, user=admin,
            role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(admin)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_subscription_session',
            return_value='https://stripe.test/x',
        ):
            response = self.client.post(
                '/api/billing/checkout-session/', self._payload(), format='json',
            )
        self.assertEqual(response.status_code, 200)

    def test_billing_role_can_upgrade(self) -> None:
        billing_user = make_user(email='bill@academy.io')
        OrganizationManager.objects.create(
            organization=self.org, user=billing_user,
            role=ManagerRole.BILLING, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(billing_user)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.create_subscription_session',
            return_value='https://stripe.test/x',
        ):
            response = self.client.post(
                '/api/billing/checkout-session/', self._payload(), format='json',
            )
        self.assertEqual(response.status_code, 200)


class CancelSubscriptionViewTests(APITestCase):
    def test_user_can_cancel_own(self) -> None:
        user = make_user(email='canceler@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.checkout.checkout_service.CheckoutService.cancel_subscription',
        ) as cancel:
            response = self.client.post(
                '/api/billing/subscription/cancel/',
                {'subject_kind': 'user'},
                format='json',
            )
        self.assertEqual(response.status_code, 200)
        kwargs = cancel.call_args.kwargs
        self.assertEqual(kwargs['subject'].organization.created_by, user)
        self.assertTrue(kwargs['at_period_end'])  # default
