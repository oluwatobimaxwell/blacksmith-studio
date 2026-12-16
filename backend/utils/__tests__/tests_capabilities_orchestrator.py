"""`Capabilities` — request-scoped registry + runner.

Covers slug resolution, unknown-slug behaviour, auth short-circuit,
and the shared-cache guarantee (multiple capabilities on the same
scope collapse to a single DB fetch)."""

from __future__ import annotations

from types import SimpleNamespace
from unittest import mock

from django.test import TestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService
from apps.users.models import CustomUser
from utils.capabilities import Capabilities, CapabilityResult


def _make_user(email: str = 'a@x.io') -> CustomUser:
    return CustomUser.objects.create_user(email=email, password='x', first_name='A')


def _make_org(owner: CustomUser, name: str = 'Acme') -> object:
    return OrganizationService().create_academy(
        name=name, owner=owner, billing_email='b@x.io',
    )


def _request_for(user: CustomUser | None) -> object:
    """Minimal DRF-ish request shim — the orchestrator only reads
    `.user`."""
    return SimpleNamespace(user=user)


class OrchestratorAuthTests(TestCase):
    def test_should_deny_anonymous_callers(self) -> None:
        user = SimpleNamespace(is_authenticated=False)
        caps = Capabilities(_request_for(user))
        result = caps.check('can_manage_members', organization=None)
        self.assertFalse(result.state)
        self.assertIn('signed in', result.reason.lower())

    def test_should_deny_when_user_is_missing_from_request(self) -> None:
        caps = Capabilities(_request_for(None))
        result = caps.check('can_manage_members')
        self.assertFalse(result.state)

    def test_should_deny_every_capability_in_bulk_for_anonymous(self) -> None:
        user = SimpleNamespace(is_authenticated=False)
        caps = Capabilities(_request_for(user))
        results = caps.all(organization=None)
        self.assertTrue(all(not r.state for r in results.values()))


class OrchestratorRegistryTests(TestCase):
    def test_should_raise_for_unknown_slugs(self) -> None:
        user = _make_user()
        caps = Capabilities(_request_for(user))
        with self.assertRaises(KeyError):
            caps.check('never_registered')

    def test_should_expose_every_registered_capability_via_registered(
        self,
    ) -> None:
        registry = Capabilities.registered()
        expected = {
            'can_manage_members',
            'can_manage_team_projects',
            'can_manage_managers',
            'can_manage_org_settings',
            'can_manage_billing',
            'can_manage_org_danger',
        }
        self.assertTrue(expected.issubset(registry.keys()))

    def test_should_return_a_copy_from_registered_so_callers_cant_mutate(
        self,
    ) -> None:
        Capabilities.registered().clear()
        # The real registry survives because `.registered()` returns
        # a copy.
        self.assertGreater(len(Capabilities.registered()), 0)


class OrchestratorCachingTests(TestCase):
    """Multiple capabilities on the same (user, org) must share a
    single OrganizationManager fetch."""

    def test_should_reuse_the_manager_lookup_across_capability_calls(
        self,
    ) -> None:
        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        caps = Capabilities(_request_for(owner))

        original_filter = OrganizationManager.objects.filter
        with mock.patch.object(
            OrganizationManager.objects,
            'filter',
            side_effect=original_filter,
        ) as filter_spy:
            first = caps.check('can_manage_members', organization=org)
            second = caps.check('can_manage_billing', organization=org)
            third = caps.check('can_manage_org_settings', organization=org)

        # Only the first check should touch the ORM; the next two hit
        # the cache. Sanity: every check still resolved to allow.
        self.assertEqual(filter_spy.call_count, 1)
        self.assertTrue(first.state and second.state and third.state)


class OrchestratorAllTests(TestCase):
    def test_should_return_every_registered_capability_with_a_result(
        self,
    ) -> None:
        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        caps = Capabilities(_request_for(owner))
        results = caps.all(organization=org)
        for slug in Capabilities.registered():
            self.assertIn(slug, results)
            self.assertIsInstance(results[slug], CapabilityResult)

    def test_should_allow_every_org_capability_for_the_owner(self) -> None:
        from utils.capabilities.org import OrgCapability

        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        caps = Capabilities(_request_for(owner))
        results = caps.all(organization=org)
        # Filter to org-scoped capabilities — project caps live in
        # the same registry but need a `project` scope, which isn't
        # what this assertion is exercising.
        org_slugs = {
            slug for slug, cls in Capabilities.registered().items()
            if issubclass(cls, OrgCapability)
        }
        for slug in org_slugs:
            result = results[slug]
            self.assertTrue(
                result.state,
                msg=f'{slug!r} unexpectedly denied for owner: {result.reason}',
            )


class OrchestratorAllowsSugarTests(TestCase):
    def test_should_expose_boolean_allows_sugar(self) -> None:
        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        caps = Capabilities(_request_for(owner))
        self.assertTrue(caps.allows('can_manage_members', organization=org))

        other = _make_user('stranger@x.io')
        caps_other = Capabilities(_request_for(other))
        self.assertFalse(
            caps_other.allows('can_manage_members', organization=org),
        )


class OrchestratorSubsetTests(TestCase):
    def test_should_run_only_the_requested_slugs(self) -> None:
        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        caps = Capabilities(_request_for(owner))
        subset = caps.subset(
            ['can_manage_billing', 'can_manage_org_danger'],
            organization=org,
        )
        self.assertEqual(
            set(subset.keys()),
            {'can_manage_billing', 'can_manage_org_danger'},
        )
        self.assertTrue(all(r.state for r in subset.values()))


class OrchestratorNonManagerTests(TestCase):
    def test_should_deny_when_the_caller_isnt_an_active_manager(self) -> None:
        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        outsider = _make_user('outsider@x.io')
        caps = Capabilities(_request_for(outsider))
        result = caps.check('can_manage_members', organization=org)
        self.assertFalse(result.state)
        self.assertIn('manager', result.reason.lower())

    def test_should_deny_when_the_manager_row_is_only_invited(self) -> None:
        owner = _make_user('owner@x.io')
        org = _make_org(owner)
        pending = _make_user('pending@x.io')
        OrganizationManager.objects.create(
            organization=org,
            user=pending,
            role=ManagerRole.ADMIN,
            status=ManagerStatus.INVITED,
            invited_email=pending.email,
        )
        caps = Capabilities(_request_for(pending))
        result = caps.check('can_manage_members', organization=org)
        self.assertFalse(result.state)

    def test_should_deny_when_no_organisation_is_in_scope(self) -> None:
        owner = _make_user('owner@x.io')
        caps = Capabilities(_request_for(owner))
        result = caps.check('can_manage_members')
        self.assertFalse(result.state)
        self.assertIn('organisation', result.reason.lower())
