"""`CalibrationSignal` — one observation the EM recorded during an interview.

Append-only audit trail. Every time the EM calls the `record_signal`
tool, a row lands here with the category (matching the canonical list
in the EM behavioral model §5.2), her quoted observation of what she
saw, and which level the signal pulls toward.

This is the evidence the EM cites in the Development Plan and the
data we use to QA the agent later.
"""

from django.db import models

from utils.models import BaseModel

from apps.ai.models.setup_interview import CalibrationLevel, InterviewPhase, SetupInterview


class SignalCategory(models.TextChoices):
    """Categories from the EM behavioral model §5.2. Closed set so the
    agent must pick one explicitly; we extend it as new patterns emerge."""

    DIAGNOSIS_VS_DESCRIPTION = (
        'diagnosis_vs_description', 'Diagnosis vs description',
    )
    VOCABULARY_PRECISION = 'vocabulary_precision', 'Vocabulary precision'
    OWNERSHIP_LANGUAGE = 'ownership_language', 'Ownership language'
    HINDSIGHT_QUALITY = 'hindsight_quality', 'Hindsight quality'
    FAILURE_COMFORT = 'failure_comfort', 'Comfort with failure'
    SYSTEM_THINKING = 'system_thinking', 'Systemic vs tactical thinking'
    ESCALATION_AWARENESS = 'escalation_awareness', 'Knowing when to escalate'
    MENTORING = 'mentoring', 'Mentions of mentoring others'
    REVIEW_GIVING = 'review_giving', 'Reviews-given language'
    OTHER = 'other', 'Other'


class CalibrationSignal(BaseModel):
    interview = models.ForeignKey(
        SetupInterview,
        on_delete=models.CASCADE,
        related_name='signals',
    )
    phase_observed_in = models.CharField(
        max_length=24,
        choices=InterviewPhase.choices,
    )
    category = models.CharField(
        max_length=32,
        choices=SignalCategory.choices,
    )
    observation = models.TextField()
    """The EM's own description of what she saw — quoted from the user
    or paraphrased. Specific, not abstract."""

    level_indication = models.CharField(
        max_length=16,
        choices=CalibrationLevel.choices,
    )

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['interview', 'created_at']),
            models.Index(fields=['category']),
        ]

    def __str__(self) -> str:
        return f'{self.category} → {self.level_indication}'
