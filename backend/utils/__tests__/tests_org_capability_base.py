"""`OrgCapability` — the intermediate base every org capability
inherits from.

Covers the boilerplate the base absorbs (missing scope, missing
manager, role check) and both extension points — overriding
`evaluate_for_manager` when the decision needs the row, and
overriding `evaluate` when the decision needs the full scope."""

from __future__ import annotations

from types import SimpleNamespace

from django.test import TestCase
from django.utils import timezone

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService
from apps.users.models import CustomUser
from utils.capabilities import Capabilities, CapabilityResult
from utils.capabilities.org import OrgCapability


def _make_user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(email=email, password='x', first_name='U')


def _make_org(owner: CustomUser) -> object:
    return OrganizationService().create_academy(
        name='Base', owner=owner, billing_email='b@x.io',
    )


def _request_for(user: CustomUser) -> object:
    return SimpleNamespace(user=user)


# ── Test fixtures (register only inside this module) ───────────────


class _TrivialCap(OrgCapability):
    """Uses the base's default role check — no overrides."""

    slug = '_trivial_cap'
    ALLOWED_ROLES = frozenset({'owner'})
    DENIED_REASON = 'You must be an owner.'


class _CustomEvaluateForManagerCap(OrgCapability):
    """Overrides `evaluate_for_manager` to inspect the row directly."""

    slug = '_custom_evaluate_for_manager_cap'

    def evaluate_for_manager(self, manager):
        # Accept any active manager whose email starts with 'admin'.
        email = getattr(getattr(manager, 'user', None), 'email', '') or ''
        if email.startswith('admin'):
            return CapabilityResult.allow()
        return CapabilityResult.deny('Not an admin-ish manager.')


class _CustomEvaluateCap(OrgCapability):
    """Overrides `evaluate` to read extra scope kwargs alongside the
    organisation."""

    slug = '_custom_evaluate_cap'

    def evaluate(self, user, **scope):
        if scope.get('feature_flag') is not True:
            return CapabilityResult.deny('Feature is off.')
        return super().evaluate(user, **scope)

    ALLOWED_ROLES = frozenset({'owner'})
    DENIED_REASON = 'Only the owner can do this even with the flag on.'


_FIXTURE_CAPS = (_TrivialCap, _CustomEvaluateForManagerCap, _CustomEvaluateCap)


def setUpModule() -> None:
    """Register the fixture capabilities before this module's tests
    run. Kept out of the global registry otherwise so orchestrator
    fanout assertions in adjacent test modules stay predictable."""
    for cap in _FIXTURE_CAPS:
        Capabilities.register(cap)


def tearDownModule() -> None:
    for cap in _FIXTURE_CAPS:
        Capabilities.unregister(cap.slug)


# ── Tests ───────────────────────────────────────────────────────────


class OrgCapabilityBaseTests(TestCase):
    def test_should_deny_when_organisation_is_missing_from_scope(self) -> None:
        owner = _make_user('owner@x.io')
        _make_org(owner)
        caps = Capabilities(_request_for(owner))
        result = caps.check('_trivial_cap')
        self.assertFalse(result.state)
        self.assertIn('organisation', result.reason.lower())

    def test_should_deny_when_caller_isnt_a_manager(self) -> None:
        owner = _make_user('owner@x.io')
        stranger = _make_user('stranger@x.io')
        org = _make_org(owner)
        caps = Capabilities(_request_for(stranger))
        result = caps.check('_trivial_cap', organization=org)
        self.assertFalse(result.state)
        self.assertIn('manager', result.reason.lower())

    def test_should_deny_when_manager_row_is_only_invited(self) -> None:
        owner = _make_user('owner@x.io')
        pending = _make_user('pending@x.io')
        org = _make_org(owner)
        OrganizationManager.objects.create(
            organization=org,
            user=pending,
            role=ManagerRole.OWNER,
            status=ManagerStatus.INVITED,
            invited_email=pending.email,
        )
        caps = Capabilities(_request_for(pending))
        result = caps.check('_trivial_cap', organization=org)
        self.assertFalse(result.state)

    def test_should_allow_when_role_is_in_allowed_roles(self) -> None:
        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        caps = Capabilities(_request_for(owner))
        result = caps.check('_trivial_cap', organization=org)
        self.assertTrue(result.state)
        self.assertEqual(result.reason, '')

    def test_should_deny_with_the_class_reason_when_role_isnt_allowed(
        self,
    ) -> None:
        owner = _make_user('owner@x.io')
        admin = _make_user('admin@x.io')
        org = _make_org(owner)
        OrganizationManager.objects.create(
            organization=org,
            user=admin,
            role=ManagerRole.ADMIN,
            status=ManagerStatus.ACTIVE,
            accepted_at=timezone.now(),
        )
        caps = Capabilities(_request_for(admin))
        result = caps.check('_trivial_cap', organization=org)
        self.assertFalse(result.state)
        self.assertEqual(result.reason, 'You must be an owner.')


class OrgCapabilityEvaluateForManagerOverrideTests(TestCase):
    def test_should_route_to_overridden_evaluate_for_manager(self) -> None:
        owner = _make_user('owner@x.io')  # doesn't start with 'admin'
        admin = _make_user('admin@x.io')
        org = _make_org(owner)
        OrganizationManager.objects.create(
            organization=org,
            user=admin,
            role=ManagerRole.ADMIN,
            status=ManagerStatus.ACTIVE,
            accepted_at=timezone.now(),
        )
        caps_owner = Capabilities(_request_for(owner))
        caps_admin = Capabilities(_request_for(admin))
        self.assertFalse(
            caps_owner.check(
                '_custom_evaluate_for_manager_cap', organization=org,
            ).state,
        )
        self.assertTrue(
            caps_admin.check(
                '_custom_evaluate_for_manager_cap', organization=org,
            ).state,
        )


class OrgCapabilityEvaluateOverrideTests(TestCase):
    def test_should_route_to_overridden_evaluate_and_still_use_super(
        self,
    ) -> None:
        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        caps = Capabilities(_request_for(owner))

        # Feature flag off — the override short-circuits to deny.
        flagged_off = caps.check('_custom_evaluate_cap', organization=org)
        self.assertFalse(flagged_off.state)
        self.assertEqual(flagged_off.reason, 'Feature is off.')

        # Feature flag on — the override falls through to super().evaluate,
        # which runs the base's manager + role checks.
        flagged_on = caps.check(
            '_custom_evaluate_cap',
            organization=org,
            feature_flag=True,
        )
        self.assertTrue(flagged_on.state)
