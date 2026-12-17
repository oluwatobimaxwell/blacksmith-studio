"""`ManagerInvitationService` — academy manager lifecycle.

Methods:
  - invite(org, *, email, role, invited_by)  — creates an `invited` row,
    fires the invite email
  - accept(token, user)                       — claim an invite
  - revoke(manager)                           — set status='removed'
  - resend(manager)                           — rotate the token, re-send
  - change_role(manager, new_role)            — Owner-only at view layer;
    service enforces last-owner protection

The view layer enforces role gates (only Owner/Admin can invite,
Owner can change roles). Service-level checks here are the safety net
for invariants the DB can't express:

  - SOFT_CAP_MANAGERS — academies don't grow unbounded managers
  - At least one Owner must remain (revoke + demote both check)
  - Invite tokens are single-use; resend rotates them
"""

from __future__ import annotations

import secrets
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.organizations.enums import ManagerRole, ManagerStatus, OrganizationKind
from apps.organizations.exceptions import TeamRoleRefused
from apps.organizations.models import Organization, OrganizationManager
from utils.refusal import Refusal

SOFT_CAP_MANAGERS = 10
INVITE_TOKEN_TTL = timedelta(days=7)


class ManagerInvitationError(Refusal):
    """Base class for service-level invitation failures. Subclasses
    map to specific 4xx responses at the view layer."""


class ManagerSoftCapReached(ManagerInvitationError):
    pass


class InviteTokenInvalid(ManagerInvitationError):
    pass


class InviteTokenExpired(ManagerInvitationError):
    pass


class LastOwnerProtected(ManagerInvitationError):
    """Cannot revoke or demote the last active Owner — every academy
    must always have at least one Owner."""


class OwnerProtected(ManagerInvitationError):
    """Active Owner rows cannot be revoked at all. To remove an Owner
    the admin must first demote them to a different role (and the
    last active Owner can't even be demoted — see
    `LastOwnerProtected`). Pending Owner invites can still be
    revoked since no one accepted them."""


class ManagerInvitationService:
    @transaction.atomic
    def invite(
        self,
        organization: Organization,
        *,
        email: str,
        role: str,
        invited_by,
    ) -> OrganizationManager:
        self._require_not_team(organization)
        active_or_pending = OrganizationManager.objects.filter(
            organization=organization,
            status__in=[ManagerStatus.ACTIVE, ManagerStatus.INVITED],
        ).count()
        if active_or_pending >= SOFT_CAP_MANAGERS:
            raise ManagerSoftCapReached(
                f'Academy manager soft cap ({SOFT_CAP_MANAGERS}) reached.',
            )

        manager = OrganizationManager.objects.create(
            organization=organization,
            invited_email=email,
            role=role,
            status=ManagerStatus.INVITED,
            invited_at=timezone.now(),
            invite_token=secrets.token_urlsafe(32),
            invite_expires_at=timezone.now() + INVITE_TOKEN_TTL,
        )
        self._send_invite_email(manager, invited_by)
        return manager

    @transaction.atomic
    def accept(self, token: str, user) -> OrganizationManager:
        manager = OrganizationManager.objects.select_for_update().filter(
            invite_token=token,
            status=ManagerStatus.INVITED,
        ).first()
        if manager is None:
            raise InviteTokenInvalid('Unknown or already-claimed invite token.')
        if manager.invite_expires_at and manager.invite_expires_at < timezone.now():
            raise InviteTokenExpired('Invite token has expired; request a fresh one.')

        manager.user = user
        manager.status = ManagerStatus.ACTIVE
        manager.accepted_at = timezone.now()
        manager.invite_token = None
        manager.invite_expires_at = None
        manager.save(update_fields=[
            'user', 'status', 'accepted_at',
            'invite_token', 'invite_expires_at', 'updated_at',
        ])
        if manager.organization.kind == OrganizationKind.TEAM:
            # An invite sent before a team's managers became roles on its members: they join as a member too.
            from apps.organizations.services.team_roles import TeamRoles

            TeamRoles().enrol(manager.organization, user)
        self._send_accepted_email(manager)
        return manager

    @transaction.atomic
    def revoke(self, manager: OrganizationManager) -> OrganizationManager:
        if manager.status == ManagerStatus.REMOVED:
            return manager
        # A pending invite to a team can still be withdrawn; a team member's role is taken away from Members.
        if manager.status == ManagerStatus.ACTIVE:
            self._require_not_team(manager.organization)
        # Active Owners can't be removed — the admin must demote them
        # first. Pending Owner invites stay revocable (no one accepted
        # them yet, so removing them is harmless).
        if (
            manager.role == ManagerRole.OWNER
            and manager.status == ManagerStatus.ACTIVE
        ):
            raise OwnerProtected(
                'Owners can\'t be removed. Demote them to a different '
                'role first.',
            )
        if self._is_last_active_owner(manager):
            raise LastOwnerProtected(
                'Cannot revoke the last active Owner. Promote another '
                'manager first.',
            )
        manager.status = ManagerStatus.REMOVED
        manager.invite_token = None
        manager.invite_expires_at = None
        manager.save(update_fields=[
            'status', 'invite_token', 'invite_expires_at', 'updated_at',
        ])
        self._send_revoked_email(manager)
        return manager

    @transaction.atomic
    def resend(self, manager: OrganizationManager) -> OrganizationManager:
        self._require_not_team(manager.organization)
        if manager.status != ManagerStatus.INVITED:
            raise ManagerInvitationError(
                'Only pending invites can be resent.',
            )
        manager.invite_token = secrets.token_urlsafe(32)
        manager.invite_expires_at = timezone.now() + INVITE_TOKEN_TTL
        manager.invited_at = timezone.now()
        manager.save(update_fields=[
            'invite_token', 'invite_expires_at', 'invited_at', 'updated_at',
        ])
        # invited_by is unknown at resend time — keep the email shape
        # the same, just resend with the new token.
        self._send_invite_email(manager, invited_by=None)
        return manager

    @transaction.atomic
    def change_role(
        self,
        manager: OrganizationManager,
        new_role: str,
    ) -> OrganizationManager:
        self._require_not_team(manager.organization)
        if manager.role == new_role:
            return manager
        if (
            manager.role == ManagerRole.OWNER
            and new_role != ManagerRole.OWNER
            and self._is_last_active_owner(manager)
        ):
            raise LastOwnerProtected(
                'Cannot demote the last active Owner. Promote another '
                'manager first.',
            )
        manager.role = new_role
        manager.save(update_fields=['role', 'updated_at'])
        return manager

    # ── helpers ────────────────────────────────────────────────────────

    @staticmethod
    def _require_not_team(organization) -> None:
        """A team's managers are roles on its members, given and changed by `TeamRoles` alone."""
        if organization.kind == OrganizationKind.TEAM:
            raise TeamRoleRefused("A team's roles are given and changed from Members.")

    @staticmethod
    def _is_last_active_owner(manager: OrganizationManager) -> bool:
        if manager.role != ManagerRole.OWNER:
            return False
        if manager.status != ManagerStatus.ACTIVE:
            return False
        other_owners = OrganizationManager.objects.filter(
            organization_id=manager.organization_id,
            role=ManagerRole.OWNER,
            status=ManagerStatus.ACTIVE,
        ).exclude(pk=manager.pk).exists()
        return not other_owners

    @staticmethod
    def _send_invite_email(manager: OrganizationManager, invited_by) -> None:
        from apps.organizations.tasks import send_manager_invite_email
        invited_by_id = getattr(invited_by, 'pk', None)
        send_manager_invite_email.delay(str(manager.pk), str(invited_by_id) if invited_by_id else '')

    @staticmethod
    def _send_accepted_email(manager: OrganizationManager) -> None:
        from apps.organizations.tasks import send_manager_invite_accepted_email
        send_manager_invite_accepted_email.delay(str(manager.pk))

    @staticmethod
    def _send_revoked_email(manager: OrganizationManager) -> None:
        from apps.organizations.tasks import send_manager_revoked_email
        send_manager_revoked_email.delay(str(manager.pk))
