"""`SprintPlanningBrief` — user-authored input that seeds sprint
planning.

Written in the `#planning` channel: the user shares what they want,
The EM (with the planning team) refines it via
`RecordSprintBriefTool`, then commits with `FinalizeSprintBriefTool`
which kicks off `NextSprintPlanningService` with the brief attached.

Distinct from `Sprint.brief` (the post-planning long-form doc the EM
writes on the materialized sprint) — this is the pre-planning intent
capture, alive only until it's `consumed` by a planning run.
"""

from django.conf import settings
from django.db import models

from apps.projects.models import Project

from utils.models import BaseModel

from apps.ai.models.conversation import Conversation


class SprintPlanningBriefStatus(models.TextChoices):
    DRAFT = 'draft', 'Draft'
    FINALIZED = 'finalized', 'Finalized'
    CONSUMED = 'consumed', 'Consumed'


class SprintPlanningBrief(BaseModel):
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='planning_briefs',
    )
    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='authored_planning_briefs',
        null=True,
        blank=True,
    )
    # The `#planning` channel row where this brief was drafted. Kept
    # for traceability — the actual conversation history lives on
    # Message rows.
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.SET_NULL,
        related_name='planning_briefs',
        null=True,
        blank=True,
    )

    problem = models.TextField(blank=True, default='')
    goals = models.TextField(blank=True, default='')
    success_criteria = models.TextField(blank=True, default='')
    constraints = models.TextField(blank=True, default='')
    notes = models.TextField(blank=True, default='')

    status = models.CharField(
        max_length=16,
        choices=SprintPlanningBriefStatus.choices,
        default=SprintPlanningBriefStatus.DRAFT,
    )

    finalized_at = models.DateTimeField(null=True, blank=True)
    consumed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            # At most one active (draft or finalized) brief per project.
            # Consumed rows accumulate as history — the constraint is
            # scoped to the live states.
            models.UniqueConstraint(
                fields=['project'],
                condition=models.Q(status__in=['draft', 'finalized']),
                name='one_active_planning_brief_per_project',
            ),
        ]
        indexes = [
            models.Index(fields=['project', 'status']),
        ]

    def __str__(self) -> str:
        return f'PlanningBrief for {self.project_id} [{self.status}]'

    @property
    def is_empty(self) -> bool:
        return not any([
            self.problem.strip(),
            self.goals.strip(),
            self.success_criteria.strip(),
            self.constraints.strip(),
            self.notes.strip(),
        ])
