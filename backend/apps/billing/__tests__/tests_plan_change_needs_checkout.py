"""A plan with no vendor subscription behind it is changed through
checkout, never through a $0 preview of a switch that would then fail."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_workspace, on_plan

from apps.billing.models import Subscription


class NeedsCheckoutTests(APITestCase):
    def setUp(self) -> None:
        self.school = make_workspace(OrganizationKind.SCHOOL)
        on_plan(self.school, 'school_starter')
        Subscription.objects.filter(organization=self.school).update(status='active', provider_subscription_id='')
        self.client.force_authenticate(self.school.created_by)
        self.body = {'subject_kind': 'organization', 'subject_id': str(self.school.pk), 'plan_slug': 'school_pro', 'interval': 'monthly'}

    def test_should_refuse_a_preview_rather_than_quote_nothing(self) -> None:
        response = self.client.post('/api/billing/proration-preview/', self.body, format='json')

        self.assertEqual(response.status_code, 409, response.content)
        self.assertEqual(response.json()['code'], 'needs_checkout')

    def test_should_refuse_the_switch_too(self) -> None:
        response = self.client.post('/api/billing/plan-change/', self.body, format='json')

        self.assertEqual(response.status_code, 409, response.content)

    def test_should_tell_the_app_to_use_checkout(self) -> None:
        response = self.client.get(f'/api/billing/academy/{self.school.pk}/subscription/')

        self.assertFalse(response.json()['has_provider_subscription'])

    def test_should_change_in_place_once_a_vendor_holds_it(self) -> None:
        Subscription.objects.filter(organization=self.school).update(provider='stripe', provider_subscription_id='sub_1')

        response = self.client.get(f'/api/billing/academy/{self.school.pk}/subscription/')

        self.assertTrue(response.json()['has_provider_subscription'])
