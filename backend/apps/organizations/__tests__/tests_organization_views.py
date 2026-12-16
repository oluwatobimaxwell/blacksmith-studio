"""HTTP-layer tests for Organization create + detail."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import Organization, OrganizationManager
from apps.organizations.services import OrganizationService
from apps.organizations.__tests__.factories import make_user


class OrganizationListCreateViewTests(APITestCase):
    def test_unauthenticated_returns_401(self) -> None:
        response = self.client.post('/api/organizations/', {})
        self.assertEqual(response.status_code, 401)

    def test_should_make_the_caller_owner_of_the_workspace_they_create(self) -> None:
        user = make_user(email='founder@x.io')
        self.client.force_authenticate(user)
        response = self.client.post('/api/organizations/', {
            'kind': 'team',
            'name': 'Lagos Code',
            'billing_email': 'billing@lagos.io',
        }, format='json')

        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body['name'], 'Lagos Code')
        self.assertTrue(body['slug'])

        # The caller is the Owner.
        org = Organization.objects.get(pk=body['id'])
        owner_manager = OrganizationManager.objects.get(organization=org, user=user)
        self.assertEqual(owner_manager.role, ManagerRole.OWNER)
        self.assertEqual(owner_manager.status, ManagerStatus.ACTIVE)

    def test_list_shows_only_managed_workspaces(self) -> None:
        alice = make_user(email='alice@x.io', first_name='Alice')
        bob = make_user(email='bob@x.io', first_name='Bob')
        OrganizationService().create_academy(
            name='Alice Academy', owner=alice, billing_email='a@x.io',
        )
        OrganizationService().create_academy(
            name='Bob Academy', owner=bob, billing_email='b@x.io',
        )

        # Alice sees her signup-seeded default workspace + the
        # academy she owns. Bob's academy stays hidden.
        self.client.force_authenticate(alice)
        response = self.client.get('/api/organizations/')
        self.assertEqual(response.status_code, 200)
        names = [r['name'] for r in response.json()]
        self.assertEqual(names, ["Alice's workspace", 'Alice Academy'])


class OrganizationDetailViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.outsider = make_user(email='out@x.io')
        self.org = OrganizationService().create_academy(
            name='Academy', owner=self.owner, billing_email='b@x.io',
        )

    def test_outsider_cannot_read(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.get(f'/api/organizations/{self.org.pk}/')
        self.assertEqual(response.status_code, 403)

    def test_owner_can_read(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.get(f'/api/organizations/{self.org.pk}/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['name'], 'Academy')

    def test_archived_org_returns_404_on_read(self) -> None:
        # Once archived, even the owner reads a 404 through the API;
        # only support tooling can still reach the row.
        OrganizationService().archive(self.org)
        self.client.force_authenticate(self.owner)
        response = self.client.get(f'/api/organizations/{self.org.pk}/')
        self.assertEqual(response.status_code, 404)

    def test_archived_org_returns_404_on_patch(self) -> None:
        OrganizationService().archive(self.org)
        self.client.force_authenticate(self.owner)
        response = self.client.patch(
            f'/api/organizations/{self.org.pk}/',
            {'name': 'Try to un-hide'}, format='json',
        )
        self.assertEqual(response.status_code, 404)

    def test_instructor_can_read(self) -> None:
        instructor = make_user(email='inst@x.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        response = self.client.get(f'/api/organizations/{self.org.pk}/')
        self.assertEqual(response.status_code, 200)

    def test_instructor_cannot_rename(self) -> None:
        instructor = make_user(email='inst@x.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        response = self.client.patch(
            f'/api/organizations/{self.org.pk}/',
            {'name': 'Renamed'}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_owner_can_rename(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.patch(
            f'/api/organizations/{self.org.pk}/',
            {'name': 'Renamed'}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.org.refresh_from_db()
        self.assertEqual(self.org.name, 'Renamed')


class PersonalOrganizationReadTests(APITestCase):
    """Personal orgs have no `OrganizationManager` row — the caller
    owns theirs via `created_by`. `IsOrgManager` has to fall back to
    that so reads of one's own personal workspace don't 403."""

    def test_caller_can_read_their_own_personal_org(self) -> None:
        from apps.organizations.services import DefaultOrganizationService

        me = make_user(email='me@x.io')
        personal = DefaultOrganizationService.ensure_for(me)
        self.client.force_authenticate(me)
        response = self.client.get(f'/api/organizations/{personal.pk}/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['id'], str(personal.pk))

    def test_outsider_still_denied_on_someone_elses_personal_org(self) -> None:
        from apps.organizations.services import DefaultOrganizationService

        me = make_user(email='me@x.io')
        stranger = make_user(email='stranger@x.io')
        personal = DefaultOrganizationService.ensure_for(me)
        self.client.force_authenticate(stranger)
        response = self.client.get(f'/api/organizations/{personal.pk}/')
        self.assertEqual(response.status_code, 403)
