"""`AgentRun` — one agent's activity within a single conversation.

In a 1:1 conversation there is exactly one `AgentRun` (e.g. Marcus's).
In a group conversation with multiple agents, each agent has its own
run so token totals, status, and error state stay scoped per agent.

The conversation owns the user + project; `AgentRun` no longer carries
them itself.
"""

from django.db import models

from apps.ai.agent_slugs import AgentSlug
from utils.models import BaseModel

from apps.ai.models.conversation import Conversation


class AgentRunStatus(models.TextChoices):
    IDLE = 'idle', 'Idle'          # waiting for the next user turn
    RUNNING = 'running', 'Running'  # mid-loop, currently calling the model
    FAILED = 'failed', 'Failed'
    COMPLETED = 'completed', 'Completed'  # run was explicitly ended


class AgentRun(BaseModel):
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name='agent_runs',
    )
    agent_slug = models.CharField(max_length=64, choices=AgentSlug.choices)
    status = models.CharField(
        max_length=16,
        choices=AgentRunStatus.choices,
        default=AgentRunStatus.IDLE,
    )
    total_input_tokens = models.PositiveIntegerField(default=0)
    total_output_tokens = models.PositiveIntegerField(default=0)
    error_message = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-created_at']
        constraints = [
            # One AgentRun per (conversation, agent) — an agent is in or
            # not in a conversation; activity rolls up onto a single row.
            models.UniqueConstraint(
                fields=['conversation', 'agent_slug'],
                name='unique_agent_run_per_conversation',
            ),
        ]
        indexes = [
            models.Index(fields=['agent_slug']),
        ]

    def __str__(self) -> str:
        return f'{self.agent_slug} run in conversation {self.conversation_id}'
