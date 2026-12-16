"""`ConversationParticipant` — a human user *or* an agent in a conversation.

Polymorphic via two nullable columns: exactly one of `user` or
`agent_slug` is set. A DB CHECK constraint enforces this; you can also
use the `is_agent` / `is_human` properties at the Python layer.
"""

from django.conf import settings
from django.db import models

from apps.ai.agent_slugs import AgentSlug
from utils.models import BaseModel

from apps.ai.models.conversation import Conversation


class ParticipantRole(models.TextChoices):
    OWNER = 'owner', 'Owner'
    MEMBER = 'member', 'Member'
    OBSERVER = 'observer', 'Observer'


class ConversationParticipant(BaseModel):
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name='participants',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='conversation_memberships',
        null=True,
        blank=True,
    )
    agent_slug = models.CharField(
        max_length=64, choices=AgentSlug.choices, blank=True, default='',
    )
    role_in_convo = models.CharField(
        max_length=16,
        choices=ParticipantRole.choices,
        default=ParticipantRole.MEMBER,
    )
    # Bumped to now() whenever the participant opens the conversation
    # (FE mark-read trigger) or posts a message of their own. Compared
    # against `Conversation.last_message_at` to decide whether there's
    # something unseen since they last looked. Null means "never read"
    # — treated as unread when the conversation has any messages.
    # Only meaningful for human participants; agents never read.
    last_read_at = models.DateTimeField(null=True, blank=True)
    # End of the most recent session we ran a performance debrief on.
    # The next chat session is anything after this stamp; on the user's
    # return after a long gap the wrap-up runs once and stamps now().
    # Only meaningful for human participants.
    last_wrapped_up_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['created_at']
        constraints = [
            # Exactly one of user / agent_slug must be set.
            models.CheckConstraint(
                check=(
                    models.Q(user__isnull=False, agent_slug='')
                    | models.Q(user__isnull=True) & ~models.Q(agent_slug='')
                ),
                name='participant_is_user_xor_agent',
            ),
            # No duplicate participants in the same conversation.
            models.UniqueConstraint(
                fields=['conversation', 'user'],
                condition=models.Q(user__isnull=False),
                name='unique_user_per_conversation',
            ),
            models.UniqueConstraint(
                fields=['conversation', 'agent_slug'],
                condition=~models.Q(agent_slug=''),
                name='unique_agent_per_conversation',
            ),
        ]

    def __str__(self) -> str:
        return self.agent_slug or (self.user.email if self.user else 'unknown')

    @property
    def is_agent(self) -> bool:
        return bool(self.agent_slug)

    @property
    def is_human(self) -> bool:
        return self.user_id is not None
