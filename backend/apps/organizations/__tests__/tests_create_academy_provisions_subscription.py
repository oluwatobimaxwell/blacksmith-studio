"""`OrganizationService.create_academy` extension: provisions the school
trial (the owner's first workspace) and an empty `CreditWallet`, so the
academy is immediately quotable and chargeable."""

from __future__ import annotations

from django.test import TestCase

from apps.billing.models import CreditWallet, Subscription
from config.test_runner import no_signup_workspace

from apps.organizations.services import OrganizationService
from apps.organizations.__tests__.factories import make_user


class CreateAcademyProvisionsSubscriptionTests(TestCase):
    def test_new_academy_starts_on_its_trial_with_an_empty_wallet(self) -> None:
        with no_signup_workspace():
            owner = make_user(email='founder@x.io')
        org = OrganizationService().create_academy(
            name='Lagos Code', owner=owner, billing_email='b@x.io',
        )

        sub = Subscription.objects.get(organization=org)
        self.assertEqual((sub.plan_slug, sub.status), ('school_trial', 'trialing'))
        self.assertIsNotNone(sub.trial_end)

        wallet = CreditWallet.objects.get(organization=org)
        self.assertEqual(wallet.purchased_balance, 0)
