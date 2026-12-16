"""`HasCapability` — the DRF permission bridge.

Covers subclass contract enforcement, the `self.message` denial
carrier, and the `has_permission` / `has_object_permission` split."""

from __future__ import annotations

from types import SimpleNamespace

from django.test import TestCase

from apps.organizations.services import OrganizationService
from apps.users.models import CustomUser
from utils.capabilities import HasCapability


def _make_user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(email=email, password='x', first_name='U')


class _ManageMembersPerm(HasCapability):
    capability_slug = 'can_manage_members'

    def get_scope(self, request, view, obj):
        return {'organization': obj}


class _NoSlugPerm(HasCapability):
    pass


class HasCapabilityContractTests(TestCase):
    def test_should_raise_when_subclass_forgets_to_set_a_slug(self) -> None:
        request = SimpleNamespace(user=_make_user('x@x.io'))
        perm = _NoSlugPerm()
        with self.assertRaises(NotImplementedError):
            perm.has_object_permission(request, view=None, obj=None)


class HasCapabilityAllowTests(TestCase):
    def test_should_allow_when_the_capability_evaluates_true(self) -> None:
        owner = _make_user('owner@x.io')
        org = OrganizationService().create_academy(
            name='Acme', owner=owner, billing_email='b@x.io',
        )
        request = SimpleNamespace(user=owner)
        perm = _ManageMembersPerm()
        self.assertTrue(perm.has_object_permission(request, view=None, obj=org))


class HasCapabilityDenyTests(TestCase):
    def test_should_deny_and_carry_the_reason_on_self_message(self) -> None:
        founder = _make_user('founder@x.io')
        outsider = _make_user('outsider@x.io')
        org = OrganizationService().create_academy(
            name='Acme', owner=founder, billing_email='b@x.io',
        )
        request = SimpleNamespace(user=outsider)
        perm = _ManageMembersPerm()
        self.assertFalse(perm.has_object_permission(request, view=None, obj=org))
        # The denial reason surfaces in DRF's 403 response body.
        self.assertIn('manager', perm.message.lower())
