from __future__ import annotations

from django.test import TestCase

from apps.organizations.models import Organization
from apps.organizations.services import DefaultOrganizationService
from apps.users.models import CustomUser


def _make_user(**overrides) -> CustomUser:
    defaults = dict(
        email='solo@example.com',
        password='hunter22',
        first_name='Solo',
    )
    defaults.update(overrides)
    return CustomUser.objects.create_user(**defaults)


class SignupCreatesDefaultWorkspaceTests(TestCase):
    def test_new_user_gets_default_workspace_via_signal(self) -> None:
        user = _make_user(email='a@x.io', first_name='Ada')
        org = Organization.objects.get(created_by=user)
        self.assertEqual(org.name, "Ada's workspace")
        self.assertEqual(org.slug, f'workspace-{user.pk}')
        # Auto-created workspaces mirror the owner's email onto
        # `billing_email` at creation so Stripe / dunning surfaces
        # always have a real address to talk to.
        self.assertEqual(org.billing_email, 'a@x.io')

    def test_empty_first_name_falls_back_to_email_local(self) -> None:
        user = _make_user(email='nameless@x.io', first_name='')
        org = Organization.objects.get(created_by=user)
        self.assertEqual(org.name, "nameless's workspace")


class EnsureForIdempotencyTests(TestCase):
    def test_calling_ensure_for_twice_is_a_noop(self) -> None:
        user = _make_user(email='idem@x.io')
        first = DefaultOrganizationService.ensure_for(user)
        second = DefaultOrganizationService.ensure_for(user)
        self.assertEqual(first.pk, second.pk)
        self.assertEqual(
            Organization.objects.filter(created_by=user).count(), 1,
        )

    def test_ensure_for_returns_signal_provisioned_org(self) -> None:
        user = _make_user(email='signal@x.io')
        original = Organization.objects.get(created_by=user)
        again = DefaultOrganizationService.ensure_for(user)
        self.assertEqual(original.pk, again.pk)
