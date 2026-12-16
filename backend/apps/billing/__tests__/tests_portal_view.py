"""Portal session endpoint + academy billing-email PATCH tests."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService

from apps.billing.services import BillingSubjectService, SubscriptionProvisioner
from apps.billing.__tests__.factories import make_user


@override_settings(DEFAULT_PAYMENT_PROVIDER='stripe', STRIPE_API_KEY='sk_test_x')
class PortalSessionViewUserScopeTests(APITestCase):
    def test_unauthenticated_returns_401(self) -> None:
        response = self.client.post('/api/billing/portal-session/', {})
        self.assertEqual(response.status_code, 401)

    def test_user_gets_portal_url(self) -> None:
        user = make_user(email='portal@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.checkout.customer_portal_service.CustomerPortalService.create_session',
            return_value='https://stripe.test/portal',
        ) as create:
            response = self.client.post('/api/billing/portal-session/', {
                'subject_kind': 'user',
                'return_path': '/settings/billing',
            }, format='json')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['url'], 'https://stripe.test/portal')
        kwargs = create.call_args.kwargs
        self.assertEqual(kwargs['return_url'].endswith('/settings/billing'), True)


class PortalSessionViewAcademyScopeTests(APITestCase):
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
            'return_path': '/academy/x/billing',
        }

    def test_missing_subject_id_returns_400(self) -> None:
        self.client.force_authenticate(self.owner)
        payload = self._payload()
        payload.pop('subject_id')
        response = self.client.post('/api/billing/portal-session/', payload, format='json')
        self.assertEqual(response.status_code, 400)

    def test_outsider_returns_403(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.post('/api/billing/portal-session/', self._payload(), format='json')
        self.assertEqual(response.status_code, 403)

    def test_instructor_role_cannot_open_portal(self) -> None:
        instructor = make_user(email='inst@academy.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        response = self.client.post('/api/billing/portal-session/', self._payload(), format='json')
        self.assertEqual(response.status_code, 403)

    def test_owner_can_open_portal(self) -> None:
        self.client.force_authenticate(self.owner)
        with mock.patch(
            'apps.billing.services.checkout.customer_portal_service.CustomerPortalService.create_session',
            return_value='https://stripe.test/academy',
        ):
            response = self.client.post('/api/billing/portal-session/', self._payload(), format='json')
        self.assertEqual(response.status_code, 200)


class AcademyBillingEmailViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@academy.io')
        self.outsider = make_user(email='outsider@x.io')
        self.org = OrganizationService().create_academy(
            name='Academy', owner=self.owner, billing_email='old@x.io',
        )
        SubscriptionProvisioner().ensure_subscription_shell(
            BillingSubjectService().for_organization(self.org),
        )

    def test_unauthorized_role_returns_403(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.patch(
            f'/api/billing/academy/{self.org.pk}/billing-email/',
            {'email': 'new@x.io'}, format='json',
        )
        self.assertEqual(response.status_code, 403)
        self.org.refresh_from_db()
        self.assertEqual(self.org.billing_email, 'old@x.io')

    def test_owner_updates_locally_when_no_provider_customer(self) -> None:
        self.client.force_authenticate(self.owner)
        with mock.patch(
            'stripe.Customer.modify',
        ) as modify:
            response = self.client.patch(
                f'/api/billing/academy/{self.org.pk}/billing-email/',
                {'email': 'new@academy.io'}, format='json',
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['email'], 'new@academy.io')
        self.org.refresh_from_db()
        self.assertEqual(self.org.billing_email, 'new@academy.io')
        # Org has no provider_customer_id yet, so nothing was synced
        # to Stripe — the FE patched locally and we'll push at next
        # checkout.
        modify.assert_not_called()

    def test_owner_syncs_to_provider_when_customer_exists(self) -> None:
        # Simulate post-checkout state.
        sub = self.org.subscription
        sub.provider = 'stripe'
        sub.provider_customer_id = 'cus_academy'
        sub.save()

        self.client.force_authenticate(self.owner)
        with mock.patch(
            'stripe.Customer.modify',
        ) as modify:
            response = self.client.patch(
                f'/api/billing/academy/{self.org.pk}/billing-email/',
                {'email': 'finance@academy.io'}, format='json',
            )
        self.assertEqual(response.status_code, 200)
        modify.assert_called_once_with('cus_academy', email='finance@academy.io')

    def test_invalid_email_returns_400(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.patch(
            f'/api/billing/academy/{self.org.pk}/billing-email/',
            {'email': 'not-an-email'}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.org.refresh_from_db()
        self.assertEqual(self.org.billing_email, 'old@x.io')
