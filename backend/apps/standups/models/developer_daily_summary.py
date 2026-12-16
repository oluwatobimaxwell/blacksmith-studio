"""`DeveloperDailySummary` — one developer's "what I shipped" read for
one project on one day, generated overnight from ingested git + sprint
activity.

This row is machine-generated on a schedule and keyed on
`(project, user, date)`: each developer's own daily work.

`organization` is denormalized off `project.organization` at write
time. It is a snapshot: if the project later moves workspace, the
historical summary still resolves under the org the work was homed in,
and the org-scoped admin feed / timezone cohorting can filter on one
indexed column without joining through `Project`.
"""

from django.conf import settings
from django.db import models

from apps.ai.agent_slugs import AgentSlug
from utils.models import BaseModel


class DeveloperDailySummary(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.PROTECT,
        related_name='daily_summaries',
    )
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='daily_summaries',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='daily_summaries',
    )

    # The local calendar day the activity covers (the developer's /
    # org's day, resolved by the cohort scheduler — not necessarily a
    # UTC day). Immutable once written.
    summary_date = models.DateField()

    # The three standup questions, structured — mirrors the shape the
    # feed already renders so the FE reads both models uniformly.
    shipped = models.TextField()
    blocked = models.TextField(blank=True, default='')
    next_up = models.TextField(blank=True, default='')

    # Counts that fed the summary (prs_opened / prs_merged /
    # review_comments / tasks_completed). Surfaced verbatim in the
    # email data-strip and admin feed so a reader can sanity-check the
    # narrative against the raw activity without a round-trip.
    source_stats = models.JSONField(default=dict, blank=True)

    # Snapshot of the developer's own `ProjectMembership.level` at
    # generation time — the admin reads each day's work at the
    # confidence level that developer was operating at, and later
    # level-ups don't rewrite history. Not `Project.level`: that is
    # the project's calibration reference and never moves, so every
    # day's row would store the same number and the arc would render
    # flat. See `DailySummaryService._developer_level`.
    developer_level = models.PositiveSmallIntegerField(null=True, blank=True)

    # The EM is the author of these updates — the same agent who used
    # to capture the standup live in the retro. Stored as a column so a
    # future secondary author can be represented without a migration.
    generated_by_agent = models.CharField(
        max_length=64,
        choices=AgentSlug.choices,
    )

    # Provenance: the `AIModel.id` the EM ran on. Blank for rows
    # produced by a non-LLM path (e.g. a future template fallback).
    generated_by_model = models.CharField(max_length=64, blank=True, default='')

    class Meta:
        ordering = ['-summary_date', '-created_at']
        indexes = [
            models.Index(fields=['organization', '-summary_date']),
            models.Index(fields=['project', '-summary_date']),
            models.Index(fields=['user', '-summary_date']),
        ]
        constraints = [
            # One summary per developer per project per day — the
            # generation task is idempotent on this triple so a
            # redelivered Celery message overwrites rather than
            # duplicates.
            models.UniqueConstraint(
                fields=['project', 'user', 'summary_date'],
                name='unique_daily_summary_per_project_user_date',
            ),
        ]

    def __str__(self) -> str:
        return (
            f'daily summary user={self.user_id} '
            f'project={self.project_id} {self.summary_date}'
        )
