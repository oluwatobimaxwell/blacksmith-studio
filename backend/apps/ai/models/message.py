"""`Message` — one turn in a conversation, regardless of who produced it.

`content_blocks` mirrors Anthropic's content shape verbatim so it can
be fed back to the model with no transformation.

Sender attribution:
  - `sender_user` is set when a real human typed the message.
  - `produced_by_run` is set when an agent produced the message (its
    assistant text *or* the tool_result blocks that follow tool_use).
  - For tool_result messages, role='user' (Anthropic's protocol) while
    `produced_by_run` is non-null — that's how we tell tool_results
    apart from human-typed user messages without inspecting blocks.
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel, SearchableModel

from apps.ai.utils import text_from_blocks
from apps.ai.models.agent_run import AgentRun
from apps.ai.models.conversation import Conversation


class MessageRole(models.TextChoices):
    USER = 'user', 'User'
    ASSISTANT = 'assistant', 'Assistant'


class Message(BaseModel, SearchableModel):
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name='messages',
    )
    role = models.CharField(max_length=16, choices=MessageRole.choices)
    content_blocks = models.JSONField()

    # Exactly one of these is set per message (enforced in code, not yet
    # at the DB layer because tool_result messages have neither — they
    # only have `produced_by_run`).
    sender_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='sent_messages',
        null=True,
        blank=True,
    )
    produced_by_run = models.ForeignKey(
        AgentRun,
        on_delete=models.SET_NULL,
        related_name='messages',
        null=True,
        blank=True,
    )

    # Anthropic-side metadata, only set on assistant messages.
    stop_reason = models.CharField(max_length=32, blank=True, default='')
    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    # What a tool call on this turn came to, keyed by its `tool_use` id,
    # for the card the thread draws for it. Kept off the block itself:
    # blocks are replayed to the model, which refuses fields it does
    # not know.
    tool_cards = models.JSONField(default=dict, blank=True)
    # The page a person's message was sent from, `{'kind': …, …}` as `PageViews` checks it: the agent is told it before
    # the message. Empty when sent from no page a kind covers.
    view = models.JSONField(default=dict, blank=True)

    # Human message management (edit / unsend). Only ever set on
    # human-typed turns in a person-to-person DM. `edited_at` stamps the
    # last content revision; `deleted_at` soft-deletes the row into an
    # "unsent" tombstone — the content is blanked at serialization so it
    # never reaches the client, but the row stays to keep thread order
    # and history intact.
    edited_at = models.DateTimeField(null=True, blank=True)
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['conversation', 'created_at']),
        ]

    def __str__(self) -> str:
        return f'{self.role} message in conversation {self.conversation_id}'

    def save(self, *args, **kwargs):
        """Persist the row, then bump the conversation's recency
        watermark when this is a new message. Editing an existing
        message (e.g. fixing a typo) intentionally does not move
        `last_message_at` — that would re-sort channels for what is
        effectively the same content."""
        is_new = self._state.adding
        super().save(*args, **kwargs)
        if is_new:
            Conversation.objects.filter(pk=self.conversation_id).update(
                last_message_at=self.created_at,
            )
            self._stamp_member_activity()

    def _stamp_member_activity(self) -> None:
        """A human turn is the member saying something, which is work
        whoever they said it to. An agent's own turn is not."""
        if self.sender_user_id is None:
            return
        from apps.organizations.services import MemberActivityStamp

        MemberActivityStamp().record(
            user=self.sender_user_id,
            project=self.conversation.project,
            at=self.created_at,
        )

    def get_search_text(self) -> str:
        return text_from_blocks(self.content_blocks)

    @property
    def is_from_human(self) -> bool:
        return self.sender_user_id is not None

    @property
    def is_from_agent(self) -> bool:
        return self.produced_by_run_id is not None and self.role == MessageRole.ASSISTANT

    @property
    def is_edited(self) -> bool:
        return self.edited_at is not None

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None


def _attachment_upload_path(instance: 'MessageAttachment', filename: str) -> str:
    return f'chat-attachments/{instance.message.conversation_id}/{filename}'


class ExtractionStatus(models.TextChoices):
    PENDING = 'pending', 'Pending'
    SKIPPED = 'skipped', 'Skipped'
    SUCCEEDED = 'succeeded', 'Succeeded'
    FAILED = 'failed', 'Failed'


class MessageAttachment(BaseModel):
    """A file attached to a `Message`. The file itself lives in default
    storage; the row carries the metadata needed to render the chip
    (name, type, size) and to authorise downloads later."""

    message = models.ForeignKey(
        Message,
        on_delete=models.CASCADE,
        related_name='attachments',
    )
    file = models.FileField(upload_to=_attachment_upload_path)
    original_name = models.CharField(max_length=255)
    content_type = models.CharField(max_length=128, blank=True, default='')
    size = models.PositiveIntegerField(default=0)

    # Anthropic Files API handle, filled in the first time this
    # attachment is sent to the model. Vendor-specific on purpose: the
    # id means nothing to another provider, so a second provider would
    # get its own column rather than fight over this one. Empty means
    # "not uploaded yet" — the sender falls back to inlining the bytes.
    anthropic_file_id = models.CharField(max_length=128, blank=True, default='')
    # The same handle on DeepSeek's Files API, for a model there.
    deepseek_file_id = models.CharField(max_length=128, blank=True, default='')

    # What a model that cannot open this file is given instead: its
    # contents as markdown. Stored on the row rather than re-read,
    # because history re-inflates on every turn *and* every tool-loop
    # pass — same reasoning as `anthropic_file_id` above.
    extracted_text = models.TextField(blank=True, default='')
    # Length of `extracted_text`. Kept apart from `size` so the budget's
    # truncation note measures the markdown, not the .docx it came from.
    extracted_bytes = models.PositiveIntegerField(default=0)
    extraction_truncated = models.BooleanField(default=False)
    extraction_status = models.CharField(
        max_length=16,
        choices=ExtractionStatus.choices,
        default=ExtractionStatus.PENDING,
    )

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['message', 'created_at']),
        ]

    def __str__(self) -> str:
        return f'attachment {self.original_name} on message {self.message_id}'
