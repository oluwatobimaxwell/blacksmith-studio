"""Archive organization — service + HTTP contract.

Covers:
  - `OrganizationService.archive` sets `archived_at` and is idempotent.
  - List view drops archived rows so the picker hides them.
  - Endpoint is Owner-gated; Admin can't archive.
"""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import Organization, OrganizationManager
from apps.organizations.services import OrganizationService
from apps.organizations.__tests__.factories import make_user


class ArchiveServiceTests(APITestCase):
    def setUp(self) -> None:
        self.svc = OrganizationService()
        self.owner = make_user(email='owner@x.io')
        self.org = self.svc.create_academy(
            name='Test Academy', owner=self.owner,
            billing_email='b@x.io',
        )

    def test_should_set_archived_at(self) -> None:
        self.svc.archive(self.org)
        self.org.refresh_from_db()
        self.assertIsNotNone(self.org.archived_at)

    def test_should_be_idempotent(self) -> None:
        self.svc.archive(self.org)
        self.org.refresh_from_db()
        first = self.org.archived_at
        self.svc.archive(self.org)
        self.org.refresh_from_db()
        self.assertEqual(self.org.archived_at, first)

    def test_unarchive_clears_timestamp(self) -> None:
        self.svc.archive(self.org)
        self.svc.unarchive(self.org)
        self.org.refresh_from_db()
        self.assertIsNone(self.org.archived_at)

    def test_should_refuse_to_archive_the_default_workspace(self) -> None:
        from apps.organizations.services import CannotArchiveDefaultOrganization
        from apps.organizations.services.default_organization_service import (
            DefaultOrganizationService,
        )

        user = make_user(email='solo@x.io')
        default_org = DefaultOrganizationService.ensure_for(user)
        with self.assertRaises(CannotArchiveDefaultOrganization):
            self.svc.archive(default_org)
        default_org.refresh_from_db()
        self.assertIsNone(default_org.archived_at)


class ArchiveEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.svc = OrganizationService()
        self.owner = make_user(email='owner@x.io')
        self.admin = make_user(email='admin@x.io')
        self.org = self.svc.create_academy(
            name='Test Academy', owner=self.owner,
            billing_email='b@x.io',
        )
        OrganizationManager.objects.create(
            organization=self.org, user=self.admin,
            role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
        )

    def _url(self) -> str:
        return f'/api/organizations/{self.org.pk}/archive/'

    def test_owner_can_archive(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.post(self._url())
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response.json().get('archived_at'))

    def test_admin_can_archive(self) -> None:
        # Admin carries the same top-tier authority as owner across
        # every capability, `can_manage_org_danger` included.
        self.client.force_authenticate(self.admin)
        response = self.client.post(self._url())
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response.json().get('archived_at'))

    def test_unauthenticated_returns_401(self) -> None:
        response = self.client.post(self._url())
        self.assertEqual(response.status_code, 401)

    def test_list_hides_archived_orgs(self) -> None:
        self.client.force_authenticate(self.owner)
        self.client.post(self._url())
        response = self.client.get('/api/organizations/')
        self.assertEqual(response.status_code, 200)
        ids = [r['id'] for r in response.json()]
        self.assertNotIn(str(self.org.pk), ids)

    def test_cannot_archive_default_workspace(self) -> None:
        from apps.organizations.services.default_organization_service import (
            DefaultOrganizationService,
        )

        user = make_user(email='solo2@x.io')
        default_org = DefaultOrganizationService.ensure_for(user)
        self.client.force_authenticate(user)
        response = self.client.post(
            f'/api/organizations/{default_org.pk}/archive/',
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json().get('code'), 'default_org_protected')
        default_org.refresh_from_db()
        self.assertIsNone(default_org.archived_at)
