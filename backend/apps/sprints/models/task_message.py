"""`TaskMessage` — something the developer said in a ticket's chat, or in a project session's.

It reaches the teammate's session while a turn is running, or starts the
next turn when none is, and `run` and `delivered_at` record which turn
read it. The teammate's answers are its turns, not messages.
"""

from django.conf import settings
from django.db import models
from django.db.models import Value

from utils.models import BaseModel

from apps.sprints.models.task import Task


class TaskMessage(BaseModel):
    #: Where it was said: a ticket, or a project session. Exactly one is set.
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='messages', null=True, blank=True)
    session = models.ForeignKey(
        'sprints.ProjectSession',
        on_delete=models.CASCADE,
        related_name='messages',
        null=True,
        blank=True,
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='+',
    )
    body = models.TextField()
    #: The ticket's chat it was said in, whose owner alone reads it. Null for a project session's.
    chat = models.ForeignKey(
        'sprints.TaskChat', on_delete=models.CASCADE, null=True, blank=True, related_name='messages'
    )
    #: The turn whose session read it. Null until one does.
    run = models.ForeignKey(
        'sprints.TaskRun',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='messages',
    )
    delivered_at = models.DateTimeField(null=True, blank=True)
    #: The ticket this message hands to a chat, when it is one: on Flow it waits, undelivered, while code may not be
    #: written on that ticket.
    ticket = models.ForeignKey(Task, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    #: Whether it hands a ticket to a chat, kept when the ticket is deleted: on Flow a brief whose ticket is gone is
    #: never delivered.
    brief = models.BooleanField(default=False)
    #: The page it was sent from, `{'kind': …, …}` as `PageViews` checks it: the teammate is told it, and its tools may
    #: act on what it shows. Empty when sent from a page no kind covers.
    view = models.JSONField(default=dict, db_default=Value({}, output_field=models.JSONField()), blank=True)
    #: When Flow sent it to a stage's agent in the owner's name: `{'stage', 'agent', 'role', 'asked'}`, what the chat shows in
    #: place of the brief. Empty for a person's own message.
    flow = models.JSONField(default=dict, db_default=Value({}, output_field=models.JSONField()), blank=True)

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['task', 'created_at']),
            models.Index(fields=['task', 'delivered_at']),
            models.Index(fields=['session', 'delivered_at']),
            models.Index(fields=['session', 'created_at']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(task__isnull=False, session__isnull=True)
                | models.Q(task__isnull=True, session__isnull=False),
                name='message_is_for_a_task_or_a_session',
            ),
        ]

    @property
    def author_name(self) -> str:
        from apps.users.serializers._utils import user_display_name

        return user_display_name(self.author) if self.author else 'The developer'

    def __str__(self) -> str:
        return f'message on {self.task_id or self.session_id}'
