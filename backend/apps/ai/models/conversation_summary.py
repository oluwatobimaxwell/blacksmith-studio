"""`ConversationSummary` — the oldest stretch of a conversation, folded
into prose so the rest still fits the model's context window.

Checkpoints chain: each fold summarises the previous summary together
with the stretch it is replacing, so a thread can be compacted any
number of times and the earliest history keeps being carried forward
rather than dropped at the first fold.

Scoped to the conversation rather than to the `AgentRun` that wrote it.
The prose is third-person and names who said what, so every agent in a
channel replays the same checkpoint instead of each paying to write
its own.
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.ai.models.conversation import Conversation
from apps.ai.models.message import Message


class ConversationSummary(BaseModel):
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name='summaries',
    )

    # The last message folded in. Replay resumes immediately after it.
    #
    # CASCADE rather than SET_NULL: without this row the summary can't
    # be positioned, and an unpositionable checkpoint is worse than
    # none — losing it falls back to replaying the full history, which
    # is correct and simply re-folds on the next turn.
    covers_through = models.ForeignKey(
        Message,
        on_delete=models.CASCADE,
        related_name='+',
    )

    summary_text = models.TextField()

    # Observability only. The messages it measured are still in the
    # table but no longer replayed, so this can't be recomputed later.
    folded_message_count = models.PositiveIntegerField(default=0)
    folded_token_estimate = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['conversation', '-created_at'])]
        verbose_name_plural = 'conversation summaries'

    def __str__(self) -> str:
        return (
            f'summary of {self.folded_message_count} messages in '
            f'conversation {self.conversation_id}'
        )

    @classmethod
    def latest_for(
        cls, conversation: Conversation,
    ) -> 'ConversationSummary | None':
        """The active checkpoint. Earlier rows stay for audit; only the
        newest is replayed, and it already carries what they said."""
        return (
            cls.objects
            .filter(conversation=conversation)
            .select_related('covers_through')
            .first()
        )

    def tail_of(self, queryset):
        """Narrow a `Message` queryset to what still travels verbatim.

        `created_at__gte` plus an explicit exclusion rather than
        `created_at__gt`: two rows can share a timestamp, and under
        `__gt` a message tying with the boundary would vanish from the
        model's view entirely. Under this form it is replayed twice
        instead — a far cheaper mistake than silence.
        """
        return queryset.filter(
            created_at__gte=self.covers_through.created_at,
        ).exclude(pk=self.covers_through_id)
