"""`DevelopmentPlan` — the EM's calibration written down.

Created by the `finalize_plan` tool at the end of a setup interview.
One interview may have many plans (revisions chain: superseded → new
version), but only one is `draft` or `accepted` at a time.

Lifecycle:
    draft        → status when `finalize_plan` fires
    accepted     → user clicked "Accept and enter the team"
    superseded   → user clicked "Ask the EM to revise" and a newer
                   version replaced this one
    expired      → status was `draft` and `expires_at` has passed
                   (Celery beat job rolls this nightly)
"""

from django.conf import settings
from django.db import models
from django.utils import timezone

from utils.models import BaseModel

from apps.ai.models.setup_interview import CalibrationLevel, SetupInterview


class PlanStatus(models.TextChoices):
    DRAFT = 'draft', 'Draft'
    ACCEPTED = 'accepted', 'Accepted'
    SUPERSEDED = 'superseded', 'Superseded'
    EXPIRED = 'expired', 'Expired'


def _default_expires_at():
    """48 hours from now. Defined as a module function (not lambda) so
    Django's migration autodetector serializes it cleanly."""
    return timezone.now() + timezone.timedelta(hours=48)


class DevelopmentPlan(BaseModel):
    interview = models.ForeignKey(
        SetupInterview,
        on_delete=models.CASCADE,
        related_name='development_plans',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='development_plans',
    )
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='development_plans',
    )

    # ── the actual plan content ─────────────────────────────────────

    starting_level = models.CharField(
        max_length=16,
        choices=[c for c in CalibrationLevel.choices if c[0] != 'undecided'],
    )
    calibration_text = models.TextField()
    """The 'Where you are' paragraph — the EM's read with specific
    evidence from the conversation. Required."""

    expected_arc_text = models.TextField()
    """One paragraph framed explicitly as a projection ('if the
    calibration holds…'), not a promise."""

    focus_areas = models.JSONField(default=list)
    """A list of {competency_code, name, focus, rationale} dicts, 2-3
    entries. `competency_code` is a rubric slug and `name` its rubric
    name; `focus` is the EM's words for what to work on inside it.
    Plans written before the slugs were enforced carry "C2"-style codes
    and no `focus`."""

    carried_over_from = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        related_name='carried_forward_to',
        null=True,
        blank=True,
    )
    """Set when this plan was cloned from a prior accepted plan on
    another project instead of being produced by a fresh interview —
    the returning-member carry-over path. Null for interview-authored
    plans."""

    # ── lifecycle ───────────────────────────────────────────────────

    status = models.CharField(
        max_length=16,
        choices=PlanStatus.choices,
        default=PlanStatus.DRAFT,
    )
    version = models.PositiveIntegerField(default=1)
    """Monotonic per-interview. Revisions create a new row (version=N+1)
    and mark the previous row as `superseded`."""

    accepted_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(default=_default_expires_at)
    """Set to created_at + 48h on insert. Beat task transitions stale
    drafts to `expired` after this point."""

    class Meta:
        ordering = ['-version']
        constraints = [
            # Only one draft/accepted plan per interview at a time.
            # Superseded / expired rows are allowed alongside.
            models.UniqueConstraint(
                fields=['interview', 'version'],
                name='unique_plan_version_per_interview',
            ),
        ]
        indexes = [
            models.Index(fields=['status', 'expires_at']),
        ]

    def __str__(self) -> str:
        return f'Plan v{self.version} for interview {self.interview_id} [{self.status}]'

    @property
    def is_active(self) -> bool:
        return self.status in {PlanStatus.DRAFT, PlanStatus.ACCEPTED}
