"""`ProjectMembership` — one person's enrollment on a project.

The project is the shared workspace (repo, sprints, board, docs); the
membership carries everything personal about being on it: the member's
own archetype and focus (which the prompt builders prefer over the
project-level defaults), and how far through the join ceremony they
are. Future per-member artifacts (curriculum) hang off this row, so
rows are never hard-deleted — removal stamps `removed_at`, and
re-assignment reactivates the existing row.

State is derived from timestamps:

  - active    → `removed_at IS NULL`
  - removed   → `removed_at IS NOT NULL`
  - onboarded → `onboarding_completed_at IS NOT NULL`

`BaseModel.created_at` doubles as "joined at".
"""

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q

from apps.projects.models.project import Archetype, Specialization
from utils.models import BaseModel


class ProjectMembershipManager(models.Manager):
    def active(self):
        return self.filter(removed_at__isnull=True)


class ProjectMembership(BaseModel):
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='memberships',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='project_memberships',
    )

    # The member's own training identity on this project. Blank until
    # they pick during the join flow; prompt surfaces fall back to the
    # project-level fields when unset.
    archetype = models.CharField(
        max_length=32,
        choices=Archetype.choices,
        blank=True,
        default='',
    )
    specialization = models.CharField(
        max_length=32,
        choices=Specialization.choices,
        blank=True,
        default='',
    )
    # What they do on the project, as the Studio asks it: a key of the workspace's `Disciplines`, plain text so a new discipline needs no
    # migration. Blank where never asked; the focus then stands for it.
    discipline = models.CharField(max_length=32, blank=True, default='')

    # Null until the member finishes the join ceremony (archetype pick
    # + EM interview). Owners are stamped at creation — their setup is
    # governed by the project-level ceremony instead.
    onboarding_completed_at = models.DateTimeField(null=True, blank=True)
    # Whether they count towards a Flow project's limits: off for an
    # observer or somebody on leave.
    counts_in_limits = models.BooleanField(default=True)

    # Member's current rolled-up level on this project. Seeded from the
    # plan's `starting_level` at acceptance and moved by later Result
    # stamps via `MembershipLevelService.recompute`. Distinct from
    # `Project.level`, which is a project-scoped calibration reference
    # that never mutates after the owner's initial acceptance.
    level = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )

    # Narrative summary of what this member contributed to the project
    # — rendered on their verified portfolio. Authored by
    # `MembershipContributionService` from the member's activity feed
    # (commits, PRs, tasks, performance signals); the apprentice can
    # override this in the curation layer once that ships. Blank until
    # first regeneration.
    contribution_summary = models.TextField(blank=True, default='')
    contribution_summary_updated_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    # When this member last did something on this project. Stamped by
    # `MemberActivityStamp` beside the workspace's `Enrollment` watermark.
    last_active_at = models.DateTimeField(null=True, blank=True)

    removed_at = models.DateTimeField(null=True, blank=True)

    objects = ProjectMembershipManager()

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['project', 'removed_at']),
            models.Index(fields=['user', 'removed_at']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'user'],
                condition=Q(removed_at__isnull=True),
                name='unique_active_membership_per_project_user',
            ),
        ]

    def __str__(self) -> str:
        state = 'removed' if self.removed_at else 'active'
        return f'user={self.user_id} on project={self.project_id} [{state}]'

    @property
    def is_active(self) -> bool:
        return self.removed_at is None

    @property
    def is_onboarded(self) -> bool:
        return self.onboarding_completed_at is not None
