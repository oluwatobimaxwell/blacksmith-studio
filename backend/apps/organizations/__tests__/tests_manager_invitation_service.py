"""`ManagerInvitationService` — invite / accept / revoke / resend /
change_role with last-owner protection and soft-cap enforcement."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import (
    InviteTokenExpired,
    InviteTokenInvalid,
    LastOwnerProtected,
    ManagerInvitationError,
    ManagerInvitationService,
    ManagerSoftCapReached,
    OrganizationService,
    OwnerProtected,
    SOFT_CAP_MANAGERS,
)
from apps.organizations.__tests__.factories import make_academy, make_user


def _patch_celery() -> mock.patch:
    """Bypass Celery — service-level tests don't care that emails are
    queued, just that the queue is asked. We `apply` instead of `delay`
    so the (no-op for fixture-only) task code is exercised inline."""
    return mock.patch(
        'apps.organizations.services.manager_invitation_service.OrganizationManager.objects',
        wraps=OrganizationManager.objects,
    )  # no-op wrapper; we mock email tasks below per-test


class InviteTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.owner = self.org.managers.first().user
        self.svc = ManagerInvitationService()

    def test_invite_creates_pending_row_with_token_and_expiry(self) -> None:
        with mock.patch(
            'apps.organizations.tasks.send_manager_invite_email.delay',
        ) as task:
            manager = self.svc.invite(
                self.org, email='inst@x.io',
                role=ManagerRole.INSTRUCTOR, invited_by=self.owner,
            )

        self.assertEqual(manager.organization, self.org)
        self.assertEqual(manager.invited_email, 'inst@x.io')
        self.assertEqual(manager.role, ManagerRole.INSTRUCTOR)
        self.assertEqual(manager.status, ManagerStatus.INVITED)
        self.assertIsNotNone(manager.invite_token)
        self.assertIsNotNone(manager.invite_expires_at)
        self.assertGreater(manager.invite_expires_at, timezone.now())
        task.assert_called_once()

    def test_invite_respects_soft_cap(self) -> None:
        # Founder counts toward the cap. Fill to one below.
        for i in range(SOFT_CAP_MANAGERS - 1):
            OrganizationManager.objects.create(
                organization=self.org, invited_email=f'i{i}@x.io',
                role=ManagerRole.INSTRUCTOR, status=ManagerStatus.INVITED,
            )
        # We're now at the cap exactly (1 owner + 9 pending = 10).
        with mock.patch(
            'apps.organizations.tasks.send_manager_invite_email.delay',
        ):
            with self.assertRaises(ManagerSoftCapReached):
                self.svc.invite(
                    self.org, email='overflow@x.io',
                    role=ManagerRole.INSTRUCTOR, invited_by=self.owner,
                )


class AcceptTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.owner = self.org.managers.first().user
        self.invitee = make_user(email='inst@x.io')
        self.svc = ManagerInvitationService()
        with mock.patch(
            'apps.organizations.tasks.send_manager_invite_email.delay',
        ):
            self.manager = self.svc.invite(
                self.org, email='inst@x.io',
                role=ManagerRole.INSTRUCTOR, invited_by=self.owner,
            )

    def test_accept_claims_invite_and_clears_token(self) -> None:
        with mock.patch(
            'apps.organizations.tasks.send_manager_invite_accepted_email.delay',
        ) as task:
            self.svc.accept(self.manager.invite_token, self.invitee)

        self.manager.refresh_from_db()
        self.assertEqual(self.manager.user, self.invitee)
        self.assertEqual(self.manager.status, ManagerStatus.ACTIVE)
        self.assertIsNotNone(self.manager.accepted_at)
        self.assertIsNone(self.manager.invite_token)
        self.assertIsNone(self.manager.invite_expires_at)
        task.assert_called_once()

    def test_accept_unknown_token_raises_invalid(self) -> None:
        with self.assertRaises(InviteTokenInvalid):
            self.svc.accept('not-a-real-token', self.invitee)

    def test_accept_expired_token_raises_expired(self) -> None:
        self.manager.invite_expires_at = timezone.now() - timedelta(days=1)
        self.manager.save()
        with self.assertRaises(InviteTokenExpired):
            self.svc.accept(self.manager.invite_token, self.invitee)

    def test_accept_already_claimed_token_raises_invalid(self) -> None:
        with mock.patch(
            'apps.organizations.tasks.send_manager_invite_accepted_email.delay',
        ):
            self.svc.accept(self.manager.invite_token, self.invitee)
        # Token was nulled on first claim; second call sees no row.
        with self.assertRaises(InviteTokenInvalid):
            self.svc.accept('previously-valid', self.invitee)


class RevokeTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.owner_manager = self.org.managers.first()
        self.svc = ManagerInvitationService()

    def test_revoke_marks_removed_and_clears_token(self) -> None:
        admin = OrganizationManager.objects.create(
            organization=self.org, invited_email='admin@x.io',
            role=ManagerRole.ADMIN, status=ManagerStatus.INVITED,
            invite_token='tok',
        )
        with mock.patch(
            'apps.organizations.tasks.send_manager_revoked_email.delay',
        ) as task:
            self.svc.revoke(admin)

        admin.refresh_from_db()
        self.assertEqual(admin.status, ManagerStatus.REMOVED)
        self.assertIsNone(admin.invite_token)
        task.assert_called_once()

    def test_revoke_active_owner_is_blocked(self) -> None:
        # Owners can't be removed from the UI at all — the admin must
        # demote them first. This holds even when more than one Owner
        # exists, so a multi-Owner academy doesn't get a back door.
        other_owner = OrganizationManager.objects.create(
            organization=self.org, user=make_user(email='owner2@x.io'),
            role=ManagerRole.OWNER, status=ManagerStatus.ACTIVE,
        )
        with self.assertRaises(OwnerProtected):
            self.svc.revoke(self.owner_manager)
        self.owner_manager.refresh_from_db()
        other_owner.refresh_from_db()
        self.assertEqual(self.owner_manager.status, ManagerStatus.ACTIVE)
        self.assertEqual(other_owner.status, ManagerStatus.ACTIVE)

    def test_revoke_pending_owner_invite_is_allowed(self) -> None:
        # Pending Owner invites are still revocable — no one accepted
        # the invite yet, so cancelling it is harmless.
        pending = OrganizationManager.objects.create(
            organization=self.org, invited_email='ownerinvite@x.io',
            role=ManagerRole.OWNER, status=ManagerStatus.INVITED,
            invite_token='tok',
        )
        with mock.patch(
            'apps.organizations.tasks.send_manager_revoked_email.delay',
        ):
            self.svc.revoke(pending)
        pending.refresh_from_db()
        self.assertEqual(pending.status, ManagerStatus.REMOVED)


class ResendTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.svc = ManagerInvitationService()
        self.invite = OrganizationManager.objects.create(
            organization=self.org, invited_email='pending@x.io',
            role=ManagerRole.ADMIN, status=ManagerStatus.INVITED,
            invite_token='old-token',
            invite_expires_at=timezone.now() + timedelta(days=1),
        )

    def test_resend_rotates_token_and_extends_expiry(self) -> None:
        with mock.patch(
            'apps.organizations.tasks.send_manager_invite_email.delay',
        ) as task:
            self.svc.resend(self.invite)

        self.invite.refresh_from_db()
        self.assertNotEqual(self.invite.invite_token, 'old-token')
        self.assertGreater(self.invite.invite_expires_at, timezone.now() + timedelta(days=6))
        task.assert_called_once()

    def test_resend_on_active_manager_raises(self) -> None:
        active = OrganizationManager.objects.create(
            organization=self.org, user=make_user(email='active@x.io'),
            role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
        )
        with self.assertRaises(ManagerInvitationError):
            self.svc.resend(active)


class ChangeRoleTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.owner_manager = self.org.managers.first()
        self.svc = ManagerInvitationService()

    def test_change_role_updates_and_persists(self) -> None:
        admin = OrganizationManager.objects.create(
            organization=self.org, user=make_user(email='admin@x.io'),
            role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
        )
        self.svc.change_role(admin, ManagerRole.BILLING)
        admin.refresh_from_db()
        self.assertEqual(admin.role, ManagerRole.BILLING)

    def test_demoting_last_owner_is_protected(self) -> None:
        with self.assertRaises(LastOwnerProtected):
            self.svc.change_role(self.owner_manager, ManagerRole.ADMIN)
        self.owner_manager.refresh_from_db()
        self.assertEqual(self.owner_manager.role, ManagerRole.OWNER)

    def test_demoting_owner_with_other_owner_is_allowed(self) -> None:
        OrganizationManager.objects.create(
            organization=self.org, user=make_user(email='owner2@x.io'),
            role=ManagerRole.OWNER, status=ManagerStatus.ACTIVE,
        )
        self.svc.change_role(self.owner_manager, ManagerRole.ADMIN)
        self.owner_manager.refresh_from_db()
        self.assertEqual(self.owner_manager.role, ManagerRole.ADMIN)
