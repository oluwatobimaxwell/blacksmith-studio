"""`SetupInterview` — the EM's calibration session with a new user.

One per ONBOARDING conversation. Holds the small set of structured
answers we read back during the run (self-rating, weekly hours, etc.)
alongside the phase the agent is currently in.

The append-only `CalibrationSignal` rows give the full audit trail;
this row is the fast-query surface that the prompt builder and the
finalisation logic actually read.
"""

from django.db import models

from utils.level_titles import LevelTitles
from utils.models import BaseModel

from apps.ai.models.conversation import Conversation


class InterviewPhase(models.TextChoices):
    OPENING = 'opening', 'Opening'
    RECENT_WORK = 'recent_work', 'Recent work'
    SELF_CALIBRATION = 'self_calibration', 'Self-calibration'
    CAPACITY = 'capacity', 'Capacity'
    GOALS = 'goals', 'Goals and growth areas'
    CLOSING = 'closing', 'Closing'
    DONE = 'done', 'Done'  # plan has been finalised


class InterviewStatus(models.TextChoices):
    IN_PROGRESS = 'in_progress', 'In progress'
    PLAN_DRAFTED = 'plan_drafted', 'Plan drafted'
    ACCEPTED = 'accepted', 'Accepted'
    ABANDONED = 'abandoned', 'Abandoned'   # user closed without finishing
    EXPIRED = 'expired', 'Expired'         # 48h plan timer ran out


class CalibrationLevel(models.TextChoices):
    """The starting levels the EM can calibrate a user to.

    L4 and L5 are intentionally absent — users earn senior, they don't
    start there. The doc is firm on this."""

    L1 = 'L1', f'L1 · {LevelTitles.of(1)}'
    L2 = 'L2', f'L2 · {LevelTitles.of(2)}'
    L3 = 'L3', f'L3 · {LevelTitles.of(3)}'
    UNDECIDED = 'undecided', 'Undecided'


class SetupInterview(BaseModel):
    conversation = models.OneToOneField(
        Conversation,
        on_delete=models.CASCADE,
        related_name='setup_interview',
    )
    status = models.CharField(
        max_length=16,
        choices=InterviewStatus.choices,
        default=InterviewStatus.IN_PROGRESS,
    )
    current_phase = models.CharField(
        max_length=24,
        choices=InterviewPhase.choices,
        default=InterviewPhase.OPENING,
    )

    # Structured answers the EM captures during the interview. The
    # `record_*` tools update these fields and append a
    # `CalibrationSignal` for audit.
    self_rating = models.CharField(
        max_length=16,
        choices=CalibrationLevel.choices,
        default=CalibrationLevel.UNDECIDED,
    )
    weekly_hours = models.PositiveSmallIntegerField(null=True, blank=True)
    goal_text = models.TextField(blank=True, default='')
    stuck_area_text = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['current_phase']),
        ]

    def __str__(self) -> str:
        return f'Setup interview {self.pk} [{self.status} · {self.current_phase}]'
