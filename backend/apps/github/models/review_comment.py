from django.db import models
from django.utils import timezone

from utils.models import BaseModel

__all__ = ['ReviewComment', 'CommentRole', 'CommentSource']


class CommentRole(models.TextChoices):
    USER = 'user', 'User'
    ASSISTANT = 'assistant', 'Assistant'
    SYSTEM = 'system', 'System'
    TOOL = 'tool', 'Tool'


class CommentSource(models.TextChoices):
    # `ACTION` used to be the writer set by the legacy reviewer's
    # `POST /prs/<n>/history` endpoint. Kept in the enum so existing
    # rows with that value stay valid; no new writers today.
    ACTION = 'action', 'Action'
    WEBHOOK = 'webhook', 'Webhook'
    BACKEND = 'backend', 'Backend'


class ReviewComment(BaseModel):
    pull_request = models.ForeignKey(
        'github.PullRequest',
        on_delete=models.CASCADE,
        related_name='review_comments',
    )
    role = models.CharField(max_length=16, choices=CommentRole.choices)
    body = models.TextField()
    source = models.CharField(
        max_length=16,
        choices=CommentSource.choices,
        default=CommentSource.WEBHOOK,
    )
    reply_to = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        related_name='replies',
        null=True,
        blank=True,
    )
    github_comment_id = models.BigIntegerField(null=True, blank=True, unique=True)
    posted_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['posted_at']
        indexes = [
            models.Index(fields=['pull_request', 'posted_at']),
        ]

    def __str__(self) -> str:
        return f'comment pr={self.pull_request_id} {self.role}'
