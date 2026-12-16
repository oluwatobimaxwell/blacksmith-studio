"""HTTP-layer tests for Manager invite / list / detail / accept endpoints."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService
from apps.organizations.__tests__.factories import make_user


def _patch_email_tasks():
    """Group the three email task patches into one helper so each test
    doesn't need a nested-with pyramid."""
    return mock.patch.multiple(
        'apps.organizations.services.manager_invitation_service',
        send_invite_email=mock.DEFAULT,
        send_accepted_email=mock.DEFAULT,
        send_revoked_email=mock.DEFAULT,
        create=False,
    ) if False else _NoEmail()


class _NoEmail:
    """Patches the three task `.delay` calls so they don't try to
    reach a real broker during tests."""

    def __enter__(self):
        self._patches = [
            mock.patch(f'apps.organizations.tasks.{name}.delay')
            for name in (
                'send_manager_invite_email',
                'send_manager_invite_accepted_email',
                'send_manager_revoked_email',
            )
        ]
        return [p.start() for p in self._patches]

    def __exit__(self, *exc):
        for p in self._patches:
            p.stop()


class ManagerInviteViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.outsider = make_user(email='out@x.io')
        self.org = OrganizationService().create_academy(
            name='Academy', owner=self.owner, billing_email='b@x.io',
        )

    def test_outsider_cannot_invite(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.post(
            f'/api/organizations/{self.org.pk}/managers/invite/',
            {'email': 'x@x.io', 'role': ManagerRole.ADMIN}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_instructor_cannot_invite(self) -> None:
        instructor = make_user(email='inst@x.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        response = self.client.post(
            f'/api/organizations/{self.org.pk}/managers/invite/',
            {'email': 'x@x.io', 'role': ManagerRole.ADMIN}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_owner_can_invite(self) -> None:
        self.client.force_authenticate(self.owner)
        with _NoEmail():
            response = self.client.post(
                f'/api/organizations/{self.org.pk}/managers/invite/',
                {'email': 'admin@x.io', 'role': ManagerRole.ADMIN}, format='json',
            )
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body['invited_email'], 'admin@x.io')
        self.assertEqual(body['role'], ManagerRole.ADMIN)
        self.assertEqual(body['status'], ManagerStatus.INVITED)


class ManagerListViewTests(APITestCase):
    def test_manager_sees_full_list(self) -> None:
        owner = make_user(email='owner@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        OrganizationManager.objects.create(
            organization=org, invited_email='pending@x.io',
            role=ManagerRole.ADMIN, status=ManagerStatus.INVITED,
        )
        self.client.force_authenticate(owner)
        response = self.client.get(f'/api/organizations/{org.pk}/managers/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 2)


class ManagerDetailViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        self.admin_user = make_user(email='admin@x.io')
        self.admin_manager = OrganizationManager.objects.create(
            organization=self.org, user=self.admin_user,
            role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
        )

    def test_admin_can_change_role(self) -> None:
        # Admin carries the same top-tier authority as owner; the
        # last-owner service-layer guard is what prevents orphaning
        # the org, not a role check at the HTTP boundary.
        self.client.force_authenticate(self.admin_user)
        response = self.client.patch(
            f'/api/organizations/{self.org.pk}/managers/{self.admin_manager.pk}/',
            {'role': ManagerRole.BILLING}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.admin_manager.refresh_from_db()
        self.assertEqual(self.admin_manager.role, ManagerRole.BILLING)

    def test_owner_can_change_role(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.patch(
            f'/api/organizations/{self.org.pk}/managers/{self.admin_manager.pk}/',
            {'role': ManagerRole.BILLING}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.admin_manager.refresh_from_db()
        self.assertEqual(self.admin_manager.role, ManagerRole.BILLING)

    def test_demoting_last_owner_returns_400_with_typed_code(self) -> None:
        owner_manager = self.org.managers.get(user=self.owner)
        self.client.force_authenticate(self.owner)
        response = self.client.patch(
            f'/api/organizations/{self.org.pk}/managers/{owner_manager.pk}/',
            {'role': ManagerRole.ADMIN}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['code'], 'last_owner_protected')

    def test_admin_can_revoke_another_manager(self) -> None:
        # Owner/Admin can revoke; the last-owner gate still applies.
        target = OrganizationManager.objects.create(
            organization=self.org, invited_email='x@x.io',
            role=ManagerRole.ADMIN, status=ManagerStatus.INVITED,
            invite_token='tok',
        )
        self.client.force_authenticate(self.admin_user)
        with _NoEmail():
            response = self.client.delete(
                f'/api/organizations/{self.org.pk}/managers/{target.pk}/',
            )
        self.assertEqual(response.status_code, 204)
        target.refresh_from_db()
        self.assertEqual(target.status, ManagerStatus.REMOVED)

    def test_revoking_active_owner_returns_400_with_typed_code(self) -> None:
        # Owners can't be removed at all — admin must demote them first.
        # Even adding a second Owner doesn't unlock the affordance.
        OrganizationManager.objects.create(
            organization=self.org, user=make_user(email='owner2@x.io'),
            role=ManagerRole.OWNER, status=ManagerStatus.ACTIVE,
        )
        owner_manager = self.org.managers.get(user=self.owner)
        self.client.force_authenticate(self.owner)
        response = self.client.delete(
            f'/api/organizations/{self.org.pk}/managers/{owner_manager.pk}/',
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['code'], 'owner_protected')
        owner_manager.refresh_from_db()
        self.assertEqual(owner_manager.status, ManagerStatus.ACTIVE)


class AcceptManagerInviteViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.invitee = make_user(email='claim@x.io')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        self.invite = OrganizationManager.objects.create(
            organization=self.org, invited_email='claim@x.io',
            role=ManagerRole.ADMIN, status=ManagerStatus.INVITED,
            invite_token='live-token',
            invite_expires_at=None,
        )

    def test_accept_with_valid_token_succeeds(self) -> None:
        self.client.force_authenticate(self.invitee)
        with _NoEmail():
            response = self.client.post(
                '/api/organizations/managers/accept/',
                {'token': 'live-token'}, format='json',
            )
        self.assertEqual(response.status_code, 200)
        self.invite.refresh_from_db()
        self.assertEqual(self.invite.user, self.invitee)
        self.assertEqual(self.invite.status, ManagerStatus.ACTIVE)

    def test_accept_with_unknown_token_returns_400(self) -> None:
        self.client.force_authenticate(self.invitee)
        response = self.client.post(
            '/api/organizations/managers/accept/',
            {'token': 'fake'}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['code'], 'invite_invalid')

    def test_accept_unauthenticated_returns_401(self) -> None:
        response = self.client.post(
            '/api/organizations/managers/accept/',
            {'token': 'live-token'}, format='json',
        )
        self.assertEqual(response.status_code, 401)
