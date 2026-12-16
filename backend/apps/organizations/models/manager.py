"""`OrganizationManager` — a person who runs an academy.

Managers have a `role` (owner / admin / instructor / billing); they're
the governance side of an academy. Students attach via the separate
`Enrollment` model — managers and enrollments are deliberately
different tables because the workflows are different (managers get an
invitation UI and dashboard access; students often arrive in bulk via
CSV).

A row may exist in two shapes:

  - `status='invited'` — `user` is null, `invited_email` carries the
    invitee's address, `invite_token` is set. Becomes claimed when the
    user accepts.
  - `status='active'` — `user` is set, `accepted_at` recorded.

Last-owner protection (don't remove or demote the only Owner) lives
in `ManagerInvitationService`, not the model — the DB doesn't know
about role transitions.
"""

from django.conf import settings
from django.db import models
from django.db.models import Q

from utils.models import BaseModel

from apps.organizations.enums import ManagerRole, ManagerStatus


class OrganizationManager(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='managers',
    )

    # Set once the invite is accepted. Null while `status='invited'`.
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='manager_memberships',
        null=True, blank=True,
    )

    # Where the invitation was sent. Kept after accept for audit; the
    # claimed user may have a different primary email.
    invited_email = models.EmailField(blank=True)

    role = models.CharField(max_length=20, choices=ManagerRole.choices)
    status = models.CharField(
        max_length=20,
        choices=ManagerStatus.choices,
        default=ManagerStatus.ACTIVE,
    )

    invited_at = models.DateTimeField(null=True, blank=True)
    accepted_at = models.DateTimeField(null=True, blank=True)

    # Single-use, regenerated on resend. Indexed so the accept-invite
    # endpoint lookup is a single-row hit.
    invite_token = models.CharField(
        max_length=64, unique=True, null=True, blank=True,
    )
    invite_expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', 'status']),
        ]
        constraints = [
            # One row per (org, user) once the user is set — prevents a
            # user holding two manager rows on the same academy.
            models.UniqueConstraint(
                fields=['organization', 'user'],
                condition=Q(user__isnull=False),
                name='unique_active_manager_per_org',
            ),
            # One pending invite per email per org — resending replaces
            # the token, not the row.
            models.UniqueConstraint(
                fields=['organization', 'invited_email'],
                condition=Q(status='invited'),
                name='unique_pending_manager_invite_per_org',
            ),
        ]

    def __str__(self) -> str:
        who = self.user.email if self.user_id else self.invited_email
        return f'{who} → {self.organization.slug} [{self.role}/{self.status}]'
