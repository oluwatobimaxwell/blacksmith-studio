"""A self-hosted workspace buys nothing from us: its trial never ends and its credits are never low."""

from __future__ import annotations

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_workspace

from apps.billing.models import Subscription
from apps.billing.serializers import SubscriptionSerializer
from apps.billing.__tests__.factories import expire_workspace


@override_settings(BILLING_MODE='usage')
class SelfHostedBillingTests(APITestCase):
    def test_should_never_report_a_self_hosted_workspace_as_expired(self) -> None:
        team = make_workspace(OrganizationKind.TEAM)
        expire_workspace(team)

        self.assertFalse(SubscriptionSerializer(Subscription.objects.get(organization=team)).data['expired'])

    def test_should_set_no_low_balance_threshold_for_a_self_hosted_workspace(self) -> None:
        team = make_workspace(OrganizationKind.TEAM)
        self.client.force_authenticate(team.created_by)

        answer = self.client.get(f'/api/billing/academy/{team.pk}/credits/')

        self.assertEqual((answer.status_code, answer.json()['low_balance_threshold']), (200, 0))
