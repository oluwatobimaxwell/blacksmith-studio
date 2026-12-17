"""`EnrollmentService` — academy student lifecycle.

Methods:
  - enroll(org, *, email, invited_by)        — single invite
  - bulk_enroll_csv(org, csv_file, *, invited_by) — many at once
  - accept(token, user)
  - revoke(enrollment)
  - resend(enrollment)

No plan caps how many people a workspace has: a workspace pays one
price however many it invites, and their AI work is paid for in
credits.

Enrollments don't carry roles (students aren't governance).
"""

from __future__ import annotations

import csv
import io
import logging
import secrets
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.organizations.enums import EnrollmentStatus
from apps.organizations.models import Enrollment, Organization
from apps.organizations.services.invited_projects import InvitedProjects
from apps.organizations.signals import enrollment_accepted, enrollment_ended, invite_renewed
from utils.refusal import Refusal

logger = logging.getLogger(__name__)

ENROLLMENT_TOKEN_TTL = timedelta(days=14)


class EnrollmentInvitationError(Refusal):
    """Base for service-level enrollment failures. Subclasses map to
    specific 4xx responses at the view layer."""


class EnrollmentTokenInvalid(EnrollmentInvitationError):
    pass


class EnrollmentTokenExpired(EnrollmentInvitationError):
    pass


class BulkEnrollCSVError(EnrollmentInvitationError):
    """CSV could not be parsed or yielded zero email rows."""


class AlreadyEnrolled(EnrollmentInvitationError):
    """The email belongs to somebody already active on the workspace —
    there is nothing to invite them to."""


class EnrollmentService:
    @transaction.atomic
    def enroll(
        self,
        organization: Organization,
        *,
        email: str,
        invited_by,
        project=None,
        role: str = '',
    ) -> Enrollment:
        """`project` targets the invite at one of the org's projects:
        acceptance then seats the member on it in the same stroke.
        `role`, on a team workspace, is what they are given on top of
        being a member when they accept (`TeamRoles`).

        One row per person, however often it is asked: an email already
        active on the workspace is not re-invited (with a project named
        it is seated on it right away), and an email with a standing
        invite gets that invite resent — retargeted when a project is
        named — rather than a second row and a second seat on the
        quota."""
        from apps.organizations.services.team_roles import TeamRoles

        invited_role = TeamRoles.invite_role(role)
        if invited_role:
            TeamRoles().require_can_give(organization, invited_role, invited_by)
        active = self.active_enrollment_for_email(organization, email)
        if active is not None:
            if project is None:
                raise AlreadyEnrolled(
                    'They are already a member of this workspace.',
                )
            from apps.projects.services import ProjectMembershipService

            ProjectMembershipService().assign(project=project, user=active.user)
            return active

        pending = (
            Enrollment.objects.select_for_update()
            .filter(
                organization=organization,
                invited_email__iexact=email,
                status=EnrollmentStatus.INVITED,
            )
            .first()
        )
        if pending is not None:
            if project is not None:
                InvitedProjects().add(pending, project)
            if role:
                # Asked again with a role: the one asked for now, a plain member included.
                pending.invited_role = invited_role
                pending.save(update_fields=['invited_role', 'updated_at'])
            return self.resend(pending)

        from apps.billing.services import SeatGate

        SeatGate().require_room_to_invite(organization)
        enrollment = self._create_invite_row(
            organization, email=email, project=project, role=invited_role,
        )
        self._send_invite_email(enrollment, invited_by)
        return enrollment

    @staticmethod
    def active_enrollment_for_email(
        organization: Organization, email: str,
    ) -> Enrollment | None:
        return (
            Enrollment.objects.select_related('user')
            .filter(
                organization=organization,
                status=EnrollmentStatus.ACTIVE,
                user__email__iexact=email,
            )
            .first()
        )

    @transaction.atomic
    def bulk_enroll_csv(
        self,
        organization: Organization,
        csv_file,
        *,
        invited_by,
    ) -> list[Enrollment]:
        emails = self._parse_csv(csv_file)
        if not emails:
            raise BulkEnrollCSVError(
                'CSV had no usable email rows. Expected an `email` column.',
            )
        out: list[Enrollment] = []
        for email in emails:
            # Same one-row-per-person rule as `enroll`, minus the
            # project: the already-active are left alone rather than
            # failing the batch.
            try:
                out.append(self.enroll(
                    organization, email=email, invited_by=invited_by,
                ))
            except AlreadyEnrolled:
                continue
        return out

    @transaction.atomic
    def accept(self, token: str, user) -> Enrollment:
        enrollment = Enrollment.objects.select_for_update().filter(
            invite_token=token, status=EnrollmentStatus.INVITED,
        ).first()
        if enrollment is None:
            raise EnrollmentTokenInvalid(
                'Unknown or already-claimed enrollment token.',
            )
        if enrollment.invite_expires_at and enrollment.invite_expires_at < timezone.now():
            raise EnrollmentTokenExpired(
                'Enrollment token has expired; request a fresh one.',
            )
        # If this user is already keyed to the org (active *or*
        # historically removed), attaching `user` to the new invite row
        # would trip the `unique_enrollment_per_org` constraint. Fold
        # the accept into the existing row so history stays on one
        # enrollment and the token can't be replayed. Two shapes:
        #   - existing ACTIVE → treat the invite as redundant, consume it.
        #   - existing REMOVED → reactivate; the invite was the admin
        #                        bringing them back onto the roster.
        # Read the target off the invite row before any folding: the
        # fold paths return a *different* row, and the project must not
        # be dropped just because the member was already on the org.
        invited = [seat.project for seat in InvitedProjects().of(enrollment)]
        existing = Enrollment.objects.select_for_update().filter(
            organization_id=enrollment.organization_id,
            user=user,
        ).exclude(pk=enrollment.pk).first()
        if existing is not None:
            self._consume_redundant_invite(enrollment)
            active = self._reactivate_if_removed(existing)
            InvitedProjects().seat(invited, user)
            enrollment_accepted.send(
                sender=EnrollmentService, invite=enrollment, enrollment=active, user=user,
            )
            return active
        enrollment.user = user
        enrollment.status = EnrollmentStatus.ACTIVE
        enrollment.accepted_at = timezone.now()
        enrollment.invite_token = None
        enrollment.invite_expires_at = None
        enrollment.save(update_fields=[
            'user', 'status', 'accepted_at',
            'invite_token', 'invite_expires_at', 'updated_at',
        ])
        self._send_accepted_email(enrollment)
        InvitedProjects().seat(invited, user)
        enrollment_accepted.send(
            sender=EnrollmentService, invite=enrollment, enrollment=enrollment, user=user,
        )
        return enrollment

    @staticmethod
    def _consume_redundant_invite(enrollment: Enrollment) -> None:
        """Mark an invite row as removed so its token can't be replayed.
        Used when accept() folds a duplicate invite into a pre-existing
        `(org, user)` enrollment."""
        enrollment.status = EnrollmentStatus.REMOVED
        enrollment.invite_token = None
        enrollment.invite_expires_at = None
        enrollment.save(update_fields=[
            'status', 'invite_token', 'invite_expires_at', 'updated_at',
        ])

    def _reactivate_if_removed(self, existing: Enrollment) -> Enrollment:
        """Bring a previously-removed enrollment back to ACTIVE and
        stamp `accepted_at`. No-op when the row is already active —
        the caller then just gets the pre-existing enrollment back."""
        if existing.status == EnrollmentStatus.ACTIVE:
            return existing
        existing.status = EnrollmentStatus.ACTIVE
        existing.accepted_at = timezone.now()
        existing.save(update_fields=[
            'status', 'accepted_at', 'updated_at',
        ])
        self._send_accepted_email(existing)
        return existing

    @transaction.atomic
    def revoke(self, enrollment: Enrollment, *, notify: bool = True) -> Enrollment:
        """`notify=False` for a caller that tells the person itself, in
        words that fit why their access ended (a work trial closing)."""
        if enrollment.status == EnrollmentStatus.REMOVED:
            return enrollment
        from apps.organizations.services.team_roles import TeamRoles

        TeamRoles().leaving(enrollment)
        enrollment.status = EnrollmentStatus.REMOVED
        enrollment.invite_token = None
        enrollment.invite_expires_at = None
        enrollment.save(update_fields=[
            'status', 'invite_token', 'invite_expires_at', 'updated_at',
        ])
        self._revoke_project_memberships(enrollment)
        enrollment_ended.send(sender=Enrollment, enrollment=enrollment)
        if notify:
            self._send_revoked_email(enrollment)
        return enrollment

    @staticmethod
    def _revoke_project_memberships(enrollment: Enrollment) -> None:
        """Leaving the org cuts project access too — memberships are
        the sole access gate, so an un-cascaded revoke would leave the
        ex-member with full workspace access. Soft-remove so the rows
        (and any future curriculum) survive, matching the per-project
        remove flow, and run the same downstream cleanup (channel
        eviction + GitHub collaborator revoke) so the ex-member's
        shared-team-space and repo access don't outlive their org
        tie."""
        if enrollment.user_id is None:
            return
        from apps.projects.models import ProjectMembership
        from apps.projects.services import ProjectMembershipService

        memberships = list(
            ProjectMembership.objects.active().filter(
                user_id=enrollment.user_id,
                project__organization_id=enrollment.organization_id,
            ).select_related('project', 'user')
        )
        if not memberships:
            return
        ProjectMembership.objects.filter(
            pk__in=[m.pk for m in memberships],
        ).update(removed_at=timezone.now())
        for membership in memberships:
            ProjectMembershipService.cascade_removal(
                project=membership.project, user=membership.user,
            )

    @transaction.atomic
    def resend(self, enrollment: Enrollment) -> Enrollment:
        if enrollment.status != EnrollmentStatus.INVITED:
            raise EnrollmentInvitationError(
                'Only pending enrollment invites can be resent.',
            )
        from apps.billing.services import SeatGate

        SeatGate().require_room_to_renew(enrollment)
        lapsed = enrollment.invite_lapsed
        enrollment.invite_token = secrets.token_urlsafe(32)
        enrollment.invite_expires_at = timezone.now() + ENROLLMENT_TOKEN_TTL
        enrollment.invited_at = timezone.now()
        enrollment.save(update_fields=[
            'invite_token', 'invite_expires_at', 'invited_at', 'updated_at',
        ])
        if lapsed:
            invite_renewed.send(sender=Enrollment, enrollment=enrollment)
        self._send_invite_email(enrollment, invited_by=None)
        return enrollment

    # ── helpers ────────────────────────────────────────────────────────

    @staticmethod
    def _create_invite_row(
        organization: Organization, *, email: str, project=None, role: str = '',
    ) -> Enrollment:
        enrollment = Enrollment.objects.create(
            organization=organization,
            invited_email=email,
            status=EnrollmentStatus.INVITED,
            invited_at=timezone.now(),
            invite_token=secrets.token_urlsafe(32),
            invite_expires_at=timezone.now() + ENROLLMENT_TOKEN_TTL,
            invited_role=role,
        )
        if project is not None:
            InvitedProjects().add(enrollment, project)
        return enrollment

    @staticmethod
    def _parse_csv(csv_file) -> list[str]:
        """Parse an uploaded CSV. Accepts both `email` headers and
        plain single-column files. Whitespace + blank rows skipped;
        duplicates within the same batch are deduped."""
        try:
            raw = csv_file.read()
            if isinstance(raw, bytes):
                raw = raw.decode('utf-8')
        except Exception as exc:  # noqa: BLE001
            logger.warning('enrollment CSV could not be read', exc_info=True)
            raise BulkEnrollCSVError('The file could not be read. Save it as a CSV in UTF-8 and upload it again.') from exc

        seen: set[str] = set()
        out: list[str] = []
        reader = csv.reader(io.StringIO(raw))
        header = None
        for row in reader:
            if not row:
                continue
            if header is None:
                header = [cell.strip().lower() for cell in row]
                if 'email' in header:
                    continue  # consumed as header — skip the actual data row below
                # No header → treat first row as data.
            email_idx = header.index('email') if header and 'email' in header else 0
            if email_idx >= len(row):
                continue
            email = row[email_idx].strip()
            if not email or email in seen:
                continue
            seen.add(email)
            out.append(email)
        return out

    @staticmethod
    def _send_invite_email(enrollment: Enrollment, invited_by) -> None:
        from apps.organizations.tasks import send_enrollment_invite_email
        invited_by_id = getattr(invited_by, 'pk', None)
        send_enrollment_invite_email.delay(
            str(enrollment.pk), str(invited_by_id) if invited_by_id else '',
        )

    @staticmethod
    def _send_accepted_email(enrollment: Enrollment) -> None:
        from apps.organizations.tasks import send_enrollment_accepted_email
        send_enrollment_accepted_email.delay(str(enrollment.pk))

    @staticmethod
    def _send_revoked_email(enrollment: Enrollment) -> None:
        from apps.organizations.tasks import send_enrollment_revoked_email
        send_enrollment_revoked_email.delay(str(enrollment.pk))
