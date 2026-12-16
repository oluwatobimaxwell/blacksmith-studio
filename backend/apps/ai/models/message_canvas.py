"""`MessageCanvas` — an interactive view an agent authored for one turn.

The body is a self-contained HTML document. It lives on its own row
rather than inside `Message.content_blocks` for the same reason
attachment bodies do: `HistorySerializer` replays every content block
to the model on every turn *and* every tool-loop pass, so a 20KB
document parked in a `tool_use` input is re-billed for the life of the
conversation. `CanvasExtractor` hoists it here at persist time and
leaves a `canvas_id` reference behind.

The HTML is never served as a document — only as a JSON string the
client injects into a sandboxed `srcdoc`. Giving it a URL of its own
would give it a real origin, which is exactly what the sandbox exists
to deny it.
"""

from django.db import models
from django.db.models import Q

from utils.models import BaseModel

from apps.ai.framework.canvas import DEFAULT_CANVAS_WIDTH
from apps.ai.models.conversation import ConversationKind
from apps.ai.models.message import Message


class MessageCanvasQuerySet(models.QuerySet):
    def readable_by(self, user) -> 'MessageCanvasQuerySet':
        """Views this user may open, by either route there is.

        Two ways to reach a canvas: being in the conversation it was
        drawn in, or being a member of the project of a sprint or task
        it has been filed against. Filing is what widens the audience —
        a view on a sprint is part of that sprint's record.

        One expression, in one place, because the alternative is three
        copies of an access rule: the retrieve view, the attach
        endpoint, and the agent's own tools all ask this exact question,
        and a rule that drifts between them is how a document ends up
        readable from somewhere it was never filed.
        """
        from apps.projects.access import ProjectAccess

        return self.filter(
            Q(message__conversation__participants__user=user)
            | ProjectAccess.member_q(user, 'attachments__sprint__project')
            | ProjectAccess.member_q(user, 'attachments__task__sprint__project'),
        ).distinct()

    def drawn_for(
        self, user, *, agent_slug: str, project_id=None,
    ) -> 'MessageCanvasQuerySet':
        """Views this agent drew in its one-to-one threads with this
        user, newest first: the shared-files rule, for drawings."""
        qs = self.latest_versions().filter(
            message__produced_by_run__agent_slug=agent_slug,
            message__conversation__kind=ConversationKind.ONE_TO_ONE,
            message__conversation__participants__user=user,
        )
        if project_id:
            qs = qs.filter(message__conversation__project_id=project_id)
        return qs.order_by('-created_at').distinct()

    def in_conversation(self, conversation) -> 'MessageCanvasQuerySet':
        """Every view drawn in one thread, newest first. Access is the
        caller's to have checked: the thread is the one they fetched."""
        return (
            self.latest_versions()
            .filter(message__conversation=conversation)
            .order_by('-created_at')
        )

    def latest_versions(self) -> 'MessageCanvasQuerySet':
        """One entry per view: the version nothing has replaced. The
        thread keeps every version as it was said; a listing is about
        what the view is now."""
        return self.filter(revisions__isnull=True)


class MessageCanvas(BaseModel):
    # Null once the turn that drew it is gone. A view filed against a
    # sprint is part of that sprint's record, and clearing an old thread
    # should not quietly take a diagram off the sprint with it — so the
    # message link breaks rather than the canvas dying. Views nobody
    # filed anywhere do still go with their message; see
    # `signals/canvas_retention.py`, which is the other half of this.
    message = models.ForeignKey(
        Message,
        on_delete=models.SET_NULL,
        related_name='canvases',
        null=True,
        blank=True,
    )

    # The `tool_use` block this canvas was hoisted out of. Lets the
    # extractor rewrite the right block and keeps the row traceable
    # back to the call that produced it.
    tool_use_id = models.CharField(max_length=128, blank=True, default='')

    # The version this one replaces, when the reader asked for a change
    # to a view rather than a new view. Every version is its own row:
    # a document never changes after the turn that drew it, which is
    # what lets the client cache one forever. Listings follow the chain
    # to its end; the thread shows each version where it was said.
    revises = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        related_name='revisions',
        null=True,
        blank=True,
    )
    version = models.PositiveIntegerField(default=1)

    title = models.CharField(max_length=120)
    summary = models.TextField(blank=True, default='')

    html = models.TextField()
    # Length of `html`. Stored so a listing can show the weight of a
    # canvas without loading the body.
    byte_size = models.PositiveIntegerField(default=0)

    # The viewport width the document was authored against. The client
    # lays it out at exactly this and scales to fit rather than
    # reflowing, so a phone mockup and a wide dashboard each keep their
    # intended shape instead of both being forced to one width.
    design_width = models.PositiveIntegerField(
        default=DEFAULT_CANVAS_WIDTH,
    )

    objects = MessageCanvasQuerySet.as_manager()

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['message', 'created_at']),
        ]

    def __str__(self) -> str:
        return f'Canvas "{self.title}" on message {self.message_id}'

    @property
    def is_orphaned(self) -> bool:
        """The conversation that drew this is gone; it survives only
        because it was filed against a sprint or a task."""
        return self.message_id is None

    def save(self, *args, **kwargs):
        self.byte_size = len(self.html)
        super().save(*args, **kwargs)
