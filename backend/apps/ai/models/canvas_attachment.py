"""`CanvasAttachment` — a view filed against the work it is about.

A canvas is drawn in a conversation and belongs to the turn that
produced it. That is where it was *said*, which is not always where it
belongs: the architecture diagram for a sprint, or the mockup for one
task, is worth finding from the sprint or the task rather than by
scrolling back through the thread.

Attaching links rather than moves. One canvas can sit in the
conversation and on a sprint and on a task at once, so the thread stays
a faithful record of what was said and the sprint still carries the
drawing.

A row per link rather than nullable columns on `MessageCanvas`, because
a canvas has several homes; two nullable FKs rather than a generic
subject, because there are exactly two kinds of home and both are
reachable from a project by a plain join. `SprintEvent` carries the same
sprint/task pair for the same reason.
"""

from django.db import models

from utils.models import ActorOwnedModel, BaseModel


class CanvasAttachment(BaseModel, ActorOwnedModel):
    """Who filed which view against what."""

    #: Gives `attached_by_user` + `attached_by_agent_slug` and an
    #: `attached_by` TeamMate property. Either the reader filed it or
    #: the agent that drew it did, and the surface says which.
    ACTOR_PREFIX = 'attached_by'
    ACTOR_USER_RELATED_NAME = 'canvas_attachments'

    canvas = models.ForeignKey(
        'ai.MessageCanvas',
        on_delete=models.CASCADE,
        related_name='attachments',
    )

    # Exactly one of these is set — see the constraint below. Both
    # cascade: an attachment is a statement about a sprint or a task,
    # and it means nothing once that is gone.
    sprint = models.ForeignKey(
        'sprints.Sprint',
        on_delete=models.CASCADE,
        related_name='canvas_attachments',
        null=True,
        blank=True,
    )
    task = models.ForeignKey(
        'sprints.Task',
        on_delete=models.CASCADE,
        related_name='canvas_attachments',
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.CheckConstraint(
                # Neither would be a link to nothing; both would leave
                # every reader of this table deciding for itself which
                # one wins.
                condition=(
                    models.Q(sprint__isnull=False, task__isnull=True)
                    | models.Q(sprint__isnull=True, task__isnull=False)
                ),
                name='canvas_attachment_exactly_one_target',
            ),
            # Attaching the same view twice is the same statement, not
            # two of them — filing it again is a no-op rather than a
            # second row the surfaces would both render.
            models.UniqueConstraint(
                fields=['canvas', 'sprint'],
                name='canvas_attachment_unique_per_sprint',
            ),
            models.UniqueConstraint(
                fields=['canvas', 'task'],
                name='canvas_attachment_unique_per_task',
            ),
        ]
        indexes = [
            models.Index(fields=['sprint', '-created_at']),
            models.Index(fields=['task', '-created_at']),
        ]

    def __str__(self) -> str:
        target = self.sprint_id or self.task_id
        return f'Canvas {self.canvas_id} attached to {target}'
