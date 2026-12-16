"""`EnrollmentService` — single + bulk invite, accept, revoke, resend."""

from __future__ import annotations

from datetime import timedelta
from io import BytesIO
from unittest import mock

from django.test import TestCase
from django.utils import timezone

from apps.billing.plans import get_plan

from apps.organizations.enums import EnrollmentStatus
from apps.organizations.models import Enrollment
from apps.organizations.services import (
    BulkEnrollCSVError,
    EnrollmentInvitationError,
    EnrollmentService,
    EnrollmentTokenExpired,
    EnrollmentTokenInvalid,
    OrganizationService,
)
from apps.projects.access import ProjectAccess
from apps.organizations.__tests__.factories import make_user, on_plan



def _patch_email() -> mock.patch:
    """Stub all enrollment email tasks at once so .delay never hits Celery."""
    targets = (
        'apps.organizations.tasks.send_enrollment_invite_email.delay',
        'apps.organizations.tasks.send_enrollment_accepted_email.delay',
        'apps.organizations.tasks.send_enrollment_revoked_email.delay',
    )
    return mock.patch.multiple('', **{})  # placeholder; see _NoEmail below


class _NoEmail:
    """Context manager stubbing the three enrollment email tasks."""

    def __enter__(self):
        self._patches = [
            mock.patch(f'apps.organizations.tasks.{name}.delay')
            for name in (
                'send_enrollment_invite_email',
                'send_enrollment_accepted_email',
                'send_enrollment_revoked_email',
            )
        ]
        return [p.start() for p in self._patches]

    def __exit__(self, *exc):
        for p in self._patches:
            p.stop()


class EnrollTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        on_plan(self.org, 'school_starter')
        self.svc = EnrollmentService()

    def test_enroll_creates_invited_row_with_token(self) -> None:
        with _NoEmail() as (invite_email_delay, *_):
            enrollment = self.svc.enroll(
                self.org, email='stu@x.io', invited_by=self.owner,
            )

        self.assertEqual(enrollment.organization, self.org)
        self.assertEqual(enrollment.invited_email, 'stu@x.io')
        self.assertEqual(enrollment.status, EnrollmentStatus.INVITED)
        self.assertIsNotNone(enrollment.invite_token)
        self.assertIsNotNone(enrollment.invite_expires_at)
        invite_email_delay.assert_called_once()

    def test_should_resend_a_standing_invite_at_the_cap(self) -> None:
        seats = get_plan('school_starter').included_seats
        with _NoEmail():
            for i in range(seats):
                self.svc.enroll(self.org, email=f's{i}@x.io', invited_by=self.owner)
            self.svc.enroll(self.org, email='s0@x.io', invited_by=self.owner)
        self.assertEqual(Enrollment.objects.count(), seats)


class BulkEnrollTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        on_plan(self.org, 'school_starter')
        self.svc = EnrollmentService()

    @staticmethod
    def _csv(rows: list[str]) -> BytesIO:
        body = '\n'.join(rows).encode('utf-8')
        return BytesIO(body)

    def test_bulk_with_header_dedups_and_creates_invites(self) -> None:
        csv_file = self._csv([
            'email',
            'a@x.io',
            'b@x.io',
            'a@x.io',   # duplicate
            '',         # blank
        ])
        with _NoEmail():
            out = self.svc.bulk_enroll_csv(
                self.org, csv_file, invited_by=self.owner,
            )
        self.assertEqual(len(out), 2)
        emails = {e.invited_email for e in out}
        self.assertEqual(emails, {'a@x.io', 'b@x.io'})

    def test_bulk_without_header_treats_first_column_as_email(self) -> None:
        csv_file = self._csv(['x@x.io', 'y@x.io'])
        with _NoEmail():
            out = self.svc.bulk_enroll_csv(
                self.org, csv_file, invited_by=self.owner,
            )
        self.assertEqual(len(out), 2)

    def test_bulk_with_no_rows_raises(self) -> None:
        csv_file = self._csv([''])
        with _NoEmail():
            with self.assertRaises(BulkEnrollCSVError):
                self.svc.bulk_enroll_csv(
                    self.org, csv_file, invited_by=self.owner,
                )

class AcceptRevokeResendTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.invitee = make_user(email='claim@x.io')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        on_plan(self.org, 'school_starter')
        self.svc = EnrollmentService()
        with _NoEmail():
            self.enrollment = self.svc.enroll(
                self.org, email='claim@x.io', invited_by=self.owner,
            )

    def test_accept_claims_invite(self) -> None:
        with _NoEmail():
            self.svc.accept(self.enrollment.invite_token, self.invitee)
        self.enrollment.refresh_from_db()
        self.assertEqual(self.enrollment.status, EnrollmentStatus.ACTIVE)
        self.assertEqual(self.enrollment.user, self.invitee)
        self.assertIsNone(self.enrollment.invite_token)

    def test_accept_unknown_token_raises_invalid(self) -> None:
        with self.assertRaises(EnrollmentTokenInvalid):
            self.svc.accept('fake', self.invitee)

    def test_accept_expired_token_raises_expired(self) -> None:
        self.enrollment.invite_expires_at = timezone.now() - timedelta(days=1)
        self.enrollment.save()
        with self.assertRaises(EnrollmentTokenExpired):
            self.svc.accept(self.enrollment.invite_token, self.invitee)

    def test_accept_consumes_redundant_invite_when_user_already_active(self) -> None:
        # First accept lands the invitee on the roster. A second invite
        # to the same email hits accept — must not violate the
        # (org, user) unique constraint.
        with _NoEmail():
            first = self.svc.accept(self.enrollment.invite_token, self.invitee)
            # Built directly: `enroll` itself now refuses to invite an
            # active member, so a redundant row only arises out of band
            # (a race, or history) — which is exactly what accept must
            # survive.
            second_invite = self.svc._create_invite_row(
                self.org, email='claim@x.io',
            )
            result = self.svc.accept(second_invite.invite_token, self.invitee)

        # The original enrollment survives; the redundant invite is
        # consumed so its token can't be replayed.
        self.assertEqual(result.pk, first.pk)
        second_invite.refresh_from_db()
        self.assertEqual(second_invite.status, EnrollmentStatus.REMOVED)
        self.assertIsNone(second_invite.invite_token)
        self.assertEqual(
            Enrollment.objects.filter(
                organization=self.org, user=self.invitee,
                status=EnrollmentStatus.ACTIVE,
            ).count(),
            1,
        )

    def test_accept_reactivates_previously_removed_enrollment(self) -> None:
        # Admin revoked the user, then re-invited them. Accept should
        # reactivate the historical row and consume the new invite so
        # created_at + accepted_at history stays on one enrollment.
        with _NoEmail():
            self.svc.accept(self.enrollment.invite_token, self.invitee)
            self.svc.revoke(self.enrollment)
            reinvite = self.svc.enroll(
                self.org, email='claim@x.io', invited_by=self.owner,
            )
            result = self.svc.accept(reinvite.invite_token, self.invitee)

        self.assertEqual(result.pk, self.enrollment.pk)
        self.assertEqual(result.status, EnrollmentStatus.ACTIVE)
        reinvite.refresh_from_db()
        self.assertEqual(reinvite.status, EnrollmentStatus.REMOVED)

    def test_revoke_marks_removed_and_clears_token(self) -> None:
        with _NoEmail():
            self.svc.revoke(self.enrollment)
        self.enrollment.refresh_from_db()
        self.assertEqual(self.enrollment.status, EnrollmentStatus.REMOVED)
        self.assertIsNone(self.enrollment.invite_token)

    def test_revoke_soft_removes_project_memberships_in_the_org(self) -> None:
        from apps.projects.models import (
            Archetype, Project, ProjectMembership, SetupPath, Specialization,
        )

        with _NoEmail():
            self.svc.accept(self.enrollment.invite_token, self.invitee)
        project = Project.objects.create(
            user=self.owner, name='Atlas', organization=self.org,
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        membership = ProjectMembership.objects.create(
            project=project, user=self.invitee,
        )
        self.enrollment.refresh_from_db()

        with _NoEmail():
            self.svc.revoke(self.enrollment)

        membership.refresh_from_db()
        self.assertIsNotNone(membership.removed_at)
        self.assertNotIn(
            project, ProjectAccess.projects_for(self.invitee),
        )

    def test_should_evict_from_project_channels_on_revoke(self) -> None:
        from apps.ai.models import (
            Conversation, ConversationKind, ConversationParticipant,
        )
        from apps.ai.services.channel_membership import ProjectChannelMembership
        from apps.projects.models import (
            Archetype, Project, ProjectMembership, SetupPath, Specialization,
        )

        with _NoEmail():
            self.svc.accept(self.enrollment.invite_token, self.invitee)
        project = Project.objects.create(
            user=self.owner, name='Atlas', organization=self.org,
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        ProjectMembership.objects.create(project=project, user=self.invitee)
        # Seed a channel + participant row so we can prove eviction.
        channel = Conversation.objects.create(
            project=project, kind=ConversationKind.CHANNEL, title='#general',
            created_by_user=self.owner,
        )
        ProjectChannelMembership.add_member_to_project_channels(
            project=project, user=self.invitee,
        )
        self.assertTrue(
            ConversationParticipant.objects.filter(
                conversation=channel, user=self.invitee,
            ).exists(),
        )
        self.enrollment.refresh_from_db()

        with _NoEmail():
            self.svc.revoke(self.enrollment)

        self.assertFalse(
            ConversationParticipant.objects.filter(
                conversation=channel, user=self.invitee,
            ).exists(),
        )

    def test_should_queue_repo_access_revoke_on_revoke(self) -> None:
        from apps.projects.models import (
            Archetype, Project, ProjectMembership, SetupPath, Specialization,
        )

        with _NoEmail():
            self.svc.accept(self.enrollment.invite_token, self.invitee)
        project = Project.objects.create(
            user=self.owner, name='Atlas', organization=self.org,
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        ProjectMembership.objects.create(project=project, user=self.invitee)
        self.enrollment.refresh_from_db()

        with _NoEmail(), mock.patch(
            'apps.github.tasks.revoke_project_repo_access.delay',
        ) as revoke_delay, self.captureOnCommitCallbacks(execute=True):
            self.svc.revoke(self.enrollment)

        revoke_delay.assert_called_once_with(str(project.pk), self.invitee.pk)

    def test_resend_on_active_enrollment_raises(self) -> None:
        with _NoEmail():
            self.svc.accept(self.enrollment.invite_token, self.invitee)
        self.enrollment.refresh_from_db()
        with self.assertRaises(EnrollmentInvitationError):
            self.svc.resend(self.enrollment)

    def test_resend_rotates_token(self) -> None:
        old_token = self.enrollment.invite_token
        with _NoEmail():
            self.svc.resend(self.enrollment)
        self.enrollment.refresh_from_db()
        self.assertNotEqual(self.enrollment.invite_token, old_token)
