"""`Enrollment` — a student attached to an academy.

Same shape as `OrganizationManager` minus the `role` field — students
don't have governance roles. Quota for `Plan.max_enrollments` counts
both `active` and `invited` rows so a seat is consumed the moment the
invite goes out.

Student projects are owned by the student's `User` row, not the
academy. An enrollment is a billing + roster fact, never a project
ownership fact (see `PLANS-AND-SUBSCRIPTION.md` §4.1 "Project
ownership").
"""

from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone

from utils.models import BaseModel

from apps.organizations.enums import EnrollmentStatus


class Enrollment(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='enrollments',
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='enrollments',
        null=True, blank=True,
    )

    invited_email = models.EmailField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=EnrollmentStatus.choices,
        default=EnrollmentStatus.ACTIVE,
    )

    invited_at = models.DateTimeField(null=True, blank=True)
    accepted_at = models.DateTimeField(null=True, blank=True)

    #: When this member last did something in this organisation —
    #: moved a ticket, pushed to a pull request, answered a review,
    #: wrote a comment, said something, sat on a call. Written where
    #: the work happens (`MemberActivityStamp`) rather than derived at
    #: read time: the roster orders and pages on it, and a figure
    #: assembled from six tables per row is one an organisation
    #: outgrows.
    #:
    #: Null means they have done none of it yet, which the roster
    #: reads as `never` rather than as quiet for a very long time.
    last_active_at = models.DateTimeField(null=True, blank=True)

    invite_token = models.CharField(
        max_length=64, unique=True, null=True, blank=True,
    )
    invite_expires_at = models.DateTimeField(null=True, blank=True)

    # The role a team workspace's invite gives on top of being a member:
    # admin or billing, granted when it is accepted (`TeamRoles`). Blank
    # for a plain member, and on every other kind of workspace.
    invited_role = models.CharField(max_length=20, blank=True, default='')


    @property
    def invited_to_project(self):
        """The first project this invite puts them on, which its email and its landing name; None for a plain
        workspace invite. Reads `invited_projects`, prefetched where a list shows many invites."""
        first = next(iter(self.invited_projects.all()), None)
        return first.project if first else None

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', 'status']),
            # The roster's order and its quiet/working split.
            models.Index(fields=['organization', '-last_active_at']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['organization', 'user'],
                condition=Q(user__isnull=False),
                name='unique_enrollment_per_org',
            ),
            models.UniqueConstraint(
                fields=['organization', 'invited_email'],
                condition=Q(status='invited'),
                name='unique_pending_enrollment_per_org',
            ),
        ]

    @property
    def invite_lapsed(self) -> bool:
        """An invite that expired before it was accepted."""
        return (
            self.status == EnrollmentStatus.INVITED
            and self.invite_expires_at is not None
            and self.invite_expires_at <= timezone.now()
        )

    @staticmethod
    def standing_invite(prefix: str = '') -> Q:
        """An invite not yet accepted that has not expired: what still
        holds a seat or a trial. `prefix` reaches it through a relation,
        as `'enrollment__'`."""
        return Q(**{f'{prefix}status': EnrollmentStatus.INVITED}) & (
            Q(**{f'{prefix}invite_expires_at__isnull': True})
            | Q(**{f'{prefix}invite_expires_at__gt': timezone.now()})
        )

    def __str__(self) -> str:
        who = self.user.email if self.user_id else self.invited_email
        return f'{who} → {self.organization.slug} [{self.status}]'
