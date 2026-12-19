"""HTTP tests for `GET /api/organizations/<org_id>/capabilities/`.

Exercises the boundary — routing, auth, 404s, and the response
envelope. The per-role decision matrix is covered exhaustively at
the framework level in `utils/__tests__/tests_org_capabilities.py`;
here we just verify the endpoint threads the right scope through
and shapes the payload correctly."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_academy, make_manager, make_user
from apps.organizations.enums import ManagerRole, ManagerStatus
from utils.capabilities import Capabilities
from utils.capabilities.org import OrgCapability
from utils.capabilities.plan import PlanCapability


def _org_capability_slugs() -> set[str]:
    """The slugs the org capabilities endpoint returns — every
    registered capability scoped to an org, role and plan alike. Filters
    project-scoped capabilities out of the expected set."""
    return {slug for slug, cls in Capabilities.registered().items() if issubclass(cls, (OrgCapability, PlanCapability))}


class OrganizationCapabilitiesViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.org = make_academy(owner=self.owner)
        self.url = f'/api/organizations/{self.org.pk}/capabilities/'

    def test_should_require_authentication(self) -> None:
        response = self.client.get(self.url)
        self.assertIn(response.status_code, (401, 403))

    def test_should_404_for_an_unknown_organisation(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.get(
            '/api/organizations/00000000-0000-0000-0000-000000000000/capabilities/',
        )
        self.assertEqual(response.status_code, 404)

    def test_should_return_every_org_capability_for_the_owner(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        capabilities = response.data['capabilities']
        # The endpoint scopes to org capabilities — project-scoped
        # slugs live on their own endpoint and should not appear
        # here.
        self.assertEqual(set(capabilities), _org_capability_slugs())
        for slug in _org_capability_slugs():
            self.assertTrue(
                capabilities[slug]['state'],
                msg=f'{slug!r} unexpectedly denied for owner.',
            )
            self.assertEqual(capabilities[slug]['reason'], '')
            if not slug.startswith('plan.'):
                self.assertNotEqual(capabilities[slug]['label'], slug)
                self.assertTrue(capabilities[slug]['description'].strip(), msg=slug)

    def test_should_return_denials_with_reasons_for_a_non_manager(self) -> None:
        outsider = make_user(email='outsider@x.io')
        self.client.force_authenticate(outsider)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        capabilities = response.data['capabilities']
        for slug, result in capabilities.items():
            self.assertFalse(result['state'], msg=f'{slug!r} unexpectedly allowed.')
            expected = 'workspace' if slug.startswith('plan.') else 'manager'
            self.assertIn(expected, result['reason'].lower())

    def test_should_return_role_specific_matrix_for_a_billing_manager(self) -> None:
        billing_user = make_user(email='billing@x.io')
        make_manager(
            self.org,
            user=billing_user,
            role=ManagerRole.BILLING,
            status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(billing_user)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        capabilities = response.data['capabilities']
        # Billing role: allows billing, denies members / team-projects /
        # managers / danger. Full matrix lives in the framework tests.
        self.assertTrue(capabilities['can_manage_billing']['state'])
        self.assertFalse(capabilities['can_manage_members']['state'])
        self.assertFalse(capabilities['can_manage_managers']['state'])
        self.assertFalse(capabilities['can_manage_org_danger']['state'])

    def test_should_shape_payload_as_top_level_capabilities_map(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.get(self.url)
        self.assertEqual(list(response.data.keys()), ['capabilities'])
        for slug, value in response.data['capabilities'].items():
            expected = {'state', 'reason'}
            if not slug.startswith('plan.'):
                expected |= {'label', 'description'}
            self.assertEqual(set(value), expected, msg=slug)

    def test_should_return_display_text_even_when_role_capability_is_denied(self) -> None:
        self.client.force_authenticate(make_user(email='outsider@x.io'))
        entry = self.client.get(self.url).data['capabilities']['can_manage_members']
        self.assertFalse(entry['state'])
        self.assertNotEqual(entry['reason'], '')
        self.assertEqual(entry['label'], 'Manage members')
        self.assertEqual(entry['description'], "Invite, remove, and re-assign the org's members.")
