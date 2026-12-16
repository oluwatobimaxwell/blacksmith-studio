"""`SprintMember` — a human user *or* an agent participating in a sprint.

Polymorphic via two nullable columns (exactly one of `user` or
`agent_slug` is set), mirroring `ConversationParticipant` so the two
surfaces feel like the same family.
"""

from django.conf import settings
from django.db import models

from apps.ai.agent_slugs import AgentSlug
from utils.models import BaseModel

from apps.sprints.models.sprint import Sprint


class SprintMemberRole(models.TextChoices):
    LEAD = 'lead', 'Lead'
    CONTRIBUTOR = 'contributor', 'Contributor'


class SprintMember(BaseModel):
    sprint = models.ForeignKey(
        Sprint,
        on_delete=models.CASCADE,
        related_name='members',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='sprint_memberships',
        null=True,
        blank=True,
    )
    agent_slug = models.CharField(
        max_length=64, choices=AgentSlug.choices, blank=True, default='',
    )
    role = models.CharField(
        max_length=16,
        choices=SprintMemberRole.choices,
        default=SprintMemberRole.CONTRIBUTOR,
    )

    class Meta:
        ordering = ['created_at']
        constraints = [
            # Exactly one of user / agent_slug must be set.
            models.CheckConstraint(
                condition=(
                    models.Q(user__isnull=False, agent_slug='')
                    | models.Q(user__isnull=True) & ~models.Q(agent_slug='')
                ),
                name='sprint_member_is_user_xor_agent',
            ),
            models.UniqueConstraint(
                fields=['sprint', 'user'],
                condition=models.Q(user__isnull=False),
                name='unique_user_per_sprint',
            ),
            models.UniqueConstraint(
                fields=['sprint', 'agent_slug'],
                condition=~models.Q(agent_slug=''),
                name='unique_agent_per_sprint',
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
