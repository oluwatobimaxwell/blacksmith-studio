from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.organizations.enums import EnrollmentStatus, ManagerStatus, OrganizationKind, TeamRole
from apps.organizations.exceptions import TeamRoleRefused
from apps.organizations.models import Enrollment, Organization, OrganizationManager

__all__ = ['TeamRoles']

#: The roles a team workspace gives by invite or change, in the order they are offered; the owner is made with the
#: workspace.
GIVEN_ROLES = (TeamRole.MEMBER, TeamRole.BILLING, TeamRole.ADMIN)


class TeamRoles:
    """Who somebody is in a team workspace: everyone is a member (an
    `Enrollment`, which is what puts them on projects), and Owner, Admin
    and Billing are an `OrganizationManager` row on top of it. The one
    place that keeps the two in step for a team: reading a role, giving
    one by invite, changing one, and taking it away when they leave.

    Owners and admins change roles; only the owner makes or unmakes an
    admin; nobody becomes owner this way, and the owner's role never
    changes."""

    # ── reading ───────────────────────────────────────────────────────

    def roles_by_user(self, organization_id) -> dict[int, TeamRole]:
        """Each manager's role by user id, in one read; anyone missing is a member."""
        rows = OrganizationManager.objects.filter(
            organization_id=organization_id, status=ManagerStatus.ACTIVE, user__isnull=False,
        ).values_list('user_id', 'role')
        return {user_id: TeamRole(role) for user_id, role in rows if role in TeamRole.values}

    def role_of(self, organization: Organization, user) -> TeamRole:
        if user is None:
            return TeamRole.MEMBER
        role = OrganizationManager.objects.filter(
            organization=organization, user=user, status=ManagerStatus.ACTIVE,
        ).values_list('role', flat=True).first()
        return TeamRole(role) if role in TeamRole.values else TeamRole.MEMBER

    def role_in_context(self, context: dict, member) -> TeamRole:
        """A member's role: their manager role, the one their invite gives, or member. The workspace's roles are
        read once per serializer context, however many rows it holds."""
        if member.user_id is None:
            return TeamRole(member.invited_role) if member.invited_role else TeamRole.MEMBER
        key = f'team_roles:{member.organization_id}'
        if key not in context:
            context[key] = self.roles_by_user(member.organization_id)
        return context[key].get(member.user_id, TeamRole.MEMBER)

    @staticmethod
    def invite_role(role: str) -> str:
        """What an invite stores of a role: blank for a plain member, which is no role on top."""
        return '' if role in ('', TeamRole.MEMBER) else role

    # ── giving ────────────────────────────────────────────────────────

    def require_can_give(self, organization: Organization, role: str, actor, *, actor_role: TeamRole | None = None) -> None:
        """`actor` may give `role` here: a role a team gives, and admin only from the owner."""
        self._require_team(organization)
        if role not in GIVEN_ROLES:
            raise TeamRoleRefused('A team has one owner, made with the workspace; that role is not given here.')
        if role == TeamRole.ADMIN and (actor_role or self.role_of(organization, actor)) != TeamRole.OWNER:
            raise TeamRoleRefused('Only the owner makes someone an admin.')

    @transaction.atomic
    def change(self, *, member: Enrollment, role: str, actor) -> TeamRole:
        """Give `member` this role. Someone not yet joined has it once they accept."""
        organization = member.organization
        roles = self.roles_by_user(organization.pk)
        actor_role = roles.get(actor.pk, TeamRole.MEMBER)
        self.require_can_give(organization, role, actor, actor_role=actor_role)
        if member.user_id is None:
            member.invited_role = self.invite_role(role)
            member.save(update_fields=['invited_role', 'updated_at'])
            return TeamRole(role)
        current = roles.get(member.user_id, TeamRole.MEMBER)
        if current == TeamRole.OWNER:
            raise TeamRoleRefused("The owner's role does not change.")
        if current == TeamRole.ADMIN and actor_role != TeamRole.OWNER:
            raise TeamRoleRefused("Only the owner changes an admin's role.")
        self._apply(organization, member.user, TeamRole(role))
        return TeamRole(role)

    def grant_invited(self, *, invite: Enrollment, user) -> None:
        """On accepting an invite: the role it carries, checked when it was sent."""
        if invite.invited_role and invite.organization.kind == OrganizationKind.TEAM:
            self._apply(invite.organization, user, TeamRole(invite.invited_role))

    def enrol(self, organization: Organization, user) -> Enrollment:
        """`user` as an active member of the team, so they can be put on projects."""
        enrollment, _ = Enrollment.objects.get_or_create(
            organization=organization, user=user,
            defaults={'status': EnrollmentStatus.ACTIVE, 'accepted_at': timezone.now(), 'invited_email': user.email},
        )
        if enrollment.status != EnrollmentStatus.ACTIVE:
            enrollment.status = EnrollmentStatus.ACTIVE
            enrollment.accepted_at = timezone.now()
            enrollment.save(update_fields=['status', 'accepted_at', 'updated_at'])
        return enrollment

    # ── leaving ───────────────────────────────────────────────────────

    def leaving(self, member: Enrollment) -> None:
        """Before `member` leaves a team: never the owner, and their role goes with them."""
        if member.user_id is None or member.organization.kind != OrganizationKind.TEAM:
            return
        if self.role_of(member.organization, member.user) == TeamRole.OWNER:
            raise TeamRoleRefused('The owner cannot be removed from the workspace.')
        self._apply(member.organization, member.user, TeamRole.MEMBER)

    # ── internals ─────────────────────────────────────────────────────

    @staticmethod
    def _require_team(organization: Organization) -> None:
        if organization.kind != OrganizationKind.TEAM:
            raise TeamRoleRefused('These roles are for team workspaces.')

    @staticmethod
    def _apply(organization: Organization, user, role: TeamRole) -> None:
        manager = OrganizationManager.objects.select_for_update().filter(organization=organization, user=user).first()
        if role == TeamRole.MEMBER:
            if manager is not None and manager.status == ManagerStatus.ACTIVE:
                manager.status = ManagerStatus.REMOVED
                manager.save(update_fields=['status', 'updated_at'])
            return
        if manager is None:
            OrganizationManager.objects.create(
                organization=organization, user=user, invited_email=user.email,
                role=role, status=ManagerStatus.ACTIVE, accepted_at=timezone.now(),
            )
            return
        manager.role = role
        manager.status = ManagerStatus.ACTIVE
        manager.accepted_at = manager.accepted_at or timezone.now()
        manager.save(update_fields=['role', 'status', 'accepted_at', 'updated_at'])
