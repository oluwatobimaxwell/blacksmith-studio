"""HTTP-layer tests for the proration preview + plan change endpoints."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService

from apps.billing.providers.base import ProrationLineItem, ProrationPreview
from apps.billing.services import BillingSubjectService, SubscriptionProvisioner
from apps.billing.__tests__.factories import make_user


def _stub_preview(amount: int = 1234) -> ProrationPreview:
    return ProrationPreview(
        prorated_amount_cents=amount,
        currency='usd',
        next_invoice_date=None,
        line_items=[ProrationLineItem(description='Premium', amount_cents=amount)],
    )


@override_settings(
    DEFAULT_PAYMENT_PROVIDER='stripe',
    STRIPE_API_KEY='sk_test_x',
)
class ProrationPreviewViewUserScopeTests(APITestCase):
    def test_unauthenticated_returns_401(self) -> None:
        response = self.client.post('/api/billing/proration-preview/', {})
        self.assertEqual(response.status_code, 401)

    def test_user_can_preview_own(self) -> None:
        user = make_user(email='u@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.subscriptions.plan_change_service.PlanChangeService.preview',
            return_value=_stub_preview(2500),
        ) as preview:
            response = self.client.post('/api/billing/proration-preview/', {
                'subject_kind': 'user',
                'plan_slug': 'max',
                'interval': 'monthly',
            }, format='json')

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body['prorated_amount_cents'], 2500)
        self.assertEqual(body['currency'], 'usd')
        self.assertEqual(body['line_items'][0]['amount_cents'], 2500)
        kwargs = preview.call_args.kwargs
        self.assertEqual(kwargs['subject'].organization.created_by, user)
        self.assertEqual(kwargs['plan_slug'], 'max')
        self.assertEqual(kwargs['interval'], 'monthly')

    def test_invalid_plan_slug_returns_400(self) -> None:
        self.client.force_authenticate(make_user(email='bad@x.io'))
        response = self.client.post('/api/billing/proration-preview/', {
            'subject_kind': 'user',
            'plan_slug': 'mystery',
            'interval': 'monthly',
        }, format='json')
        self.assertEqual(response.status_code, 400)


@override_settings(
    DEFAULT_PAYMENT_PROVIDER='stripe',
    STRIPE_API_KEY='sk_test_x',
)
class PlanChangeViewUserScopeTests(APITestCase):
    def test_user_can_change_own_plan(self) -> None:
        user = make_user(email='changer@x.io')
        self.client.force_authenticate(user)
        with mock.patch(
            'apps.billing.services.subscriptions.plan_change_service.PlanChangeService.change',
        ) as change:
            response = self.client.post('/api/billing/plan-change/', {
                'subject_kind': 'user',
                'plan_slug': 'max',
                'interval': 'annual',
            }, format='json')

        self.assertEqual(response.status_code, 200)
        kwargs = change.call_args.kwargs
        self.assertEqual(kwargs['subject'].organization.created_by, user)
        self.assertEqual(kwargs['plan_slug'], 'max')
        self.assertEqual(kwargs['interval'], 'annual')


class PlanChangeViewAcademyScopeTests(APITestCase):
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
        }

    def test_outsider_returns_403(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.post(
            '/api/billing/plan-change/', self._payload(), format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_instructor_cannot_change_plan(self) -> None:
        instructor = make_user(email='inst@academy.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        response = self.client.post(
            '/api/billing/plan-change/', self._payload(), format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_owner_can_change_plan(self) -> None:
        self.client.force_authenticate(self.owner)
        with mock.patch(
            'apps.billing.services.subscriptions.plan_change_service.PlanChangeService.change',
        ) as change:
            response = self.client.post(
                '/api/billing/plan-change/', self._payload(), format='json',
            )
        self.assertEqual(response.status_code, 200)
        kwargs = change.call_args.kwargs
        self.assertEqual(kwargs['subject'].organization, self.org)
