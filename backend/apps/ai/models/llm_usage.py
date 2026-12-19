"""`LLMUsage` — one row per LLM API call.

Every `provider.generate(...)` we make lands here so we can attribute
cost back to the user / project / conversation / message that caused
it. Multiple `LLMUsage` rows can roll into a single user-facing
`Message` (agent turn + the cheap channel router that picked the
agent, for example) — the table is the single source of truth for
the cost ledger.
"""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel


class LLMUsageKind(models.TextChoices):
    AGENT_TURN = 'agent_turn', 'Agent turn'
    CHANNEL_ROUTER = 'channel_router', 'Channel router'
    #: Whether a chat turn should reason first. Recorded, never charged.
    REASONING_DECISION = 'reasoning_decision', 'Reasoning decision'
    TASK_ROUTER = 'task_router', 'Task router'
    EMBEDDING = 'embedding', 'Embedding'
    VOICE_SETTLEMENT = 'voice_settlement', 'Voice settlement'
    ACTIVITY_SUMMARY = 'activity_summary', 'Daily activity summary'
    PROJECT_BRIEFING = 'project_briefing', 'Project briefing'
    HISTORY_COMPACTION = 'history_compaction', 'History compaction'
    # The sandbox developer. Split by activity rather than lumped
    # together because a review reads a whole repository and a chat
    # question reads a file, and one average over both describes
    # neither. Building the sandbox is not among them: it is a clone,
    # and a clone spends no tokens.
    CODE_REVIEW = 'code_review', 'Code review'
    CODEBASE_QUESTION = 'codebase_question', 'Codebase question'
    PR_REPLY = 'pr_reply', 'Pull request reply'
    SPRINT_PLANNING = 'sprint_planning', 'Sprint planning'
    TICKET_WRITING = 'ticket_writing', 'Ticket writing'
    CODEBASE_DESIGN = 'codebase_design', 'Codebase design'
    TICKET_COORDINATOR = 'ticket_coordinator', 'Ticket coordinator'
    #: An installed app asking Studio's AI gateway for a model call.
    APP_CALL = 'app_call', 'App call'


class LLMUsage(BaseModel):
    """One LLM API call. Every nullable FK is a scoping dimension —
    fill in as much context as the caller has, leave the rest null.

    `provider_cost_usd_micros` is the measured COGS for this call in
    USD × 1,000,000 (integer micros, sub-cent precision). Computed at
    write-time from the catalog's `usd_per_kilo_*` rates against the
    token columns. Margin-watch queries roll this up per tier and
    period.
    """

    provider = models.CharField(max_length=32)
    model = models.CharField(max_length=64)
    kind = models.CharField(max_length=32, choices=LLMUsageKind.choices)

    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    cached_input_tokens = models.PositiveIntegerField(default=0)
    cache_creation_input_tokens = models.PositiveIntegerField(default=0)

    provider_cost_usd_micros = models.PositiveBigIntegerField(default=0)

    # Credits this call cost the payer, under the active model's credit
    # formula (same formula that debits the wallet). The register of
    # "who spent credits, on what" — populated for every metered call;
    # null for calls made outside a billing context (e.g. system jobs).
    # NOTE: token-derived, so it reflects LLM spend. Flat per-action
    # charges (project planning, sprint plan) are billed separately and
    # are not represented on a single row here.
    credits_charged = models.PositiveIntegerField(null=True, blank=True)

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )
    # The organization that pays (the project's workspace / team). This
    # is the billing subject; `user` above is only who triggered it.
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )
    conversation = models.ForeignKey(
        'ai.Conversation',
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )
    agent_run = models.ForeignKey(
        'ai.AgentRun',
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )
    message = models.ForeignKey(
        'ai.Message',
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )
    # The app whose call this was, its version and its installation in the paying workspace; empty for a call no app
    # made, such as the chat itself.
    app = models.ForeignKey(
        'studio_apps.App',
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )
    app_version = models.ForeignKey(
        'studio_apps.AppVersion',
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )
    app_installation = models.ForeignKey(
        'studio_apps.AppInstallation',
        on_delete=models.SET_NULL,
        related_name='llm_usages',
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['organization', '-created_at']),
            models.Index(fields=['conversation', '-created_at']),
            models.Index(fields=['project', '-created_at']),
            models.Index(fields=['app_installation', '-created_at']),
            models.Index(fields=['kind']),
            models.Index(fields=['provider', 'model', '-created_at']),
        ]

    def __str__(self) -> str:
        return (
            f'{self.kind} {self.model} '
            f'({self.input_tokens}+{self.output_tokens} tokens, '
            f'${self.provider_cost_usd_micros / 1_000_000:.6f})'
        )

    @property
    def total_tokens(self) -> int:
        return (
            self.input_tokens
            + self.output_tokens
            + self.cached_input_tokens
            + self.cache_creation_input_tokens
        )

    @property
    def provider_cost_usd(self) -> float:
        return self.provider_cost_usd_micros / 1_000_000
