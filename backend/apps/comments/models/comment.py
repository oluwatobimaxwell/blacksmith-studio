from __future__ import annotations

from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models

from utils.models import ActorOwnedModel, BaseModel


class Comment(BaseModel, ActorOwnedModel):
    ACTOR_PREFIX = 'author'
    ACTOR_USER_RELATED_NAME = 'comments'

    subject_type = models.ForeignKey(
        ContentType,
        on_delete=models.CASCADE,
        related_name='+',
    )
    subject_id = models.UUIDField()
    subject = GenericForeignKey('subject_type', 'subject_id')

    body = models.TextField(blank=False)

    deleted_at = models.DateTimeField(null=True, blank=True)
    edited_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['subject_type', 'subject_id', 'created_at']),
            models.Index(fields=['subject_type', 'subject_id', 'deleted_at']),
        ]

    def __str__(self) -> str:
        return f'comment by {self.author.display_name} on {self.subject_type_id}:{self.subject_id}'

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None
