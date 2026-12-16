"""`AttachmentInflater` — `MessageAttachment` rows → Anthropic content
blocks, under a budget.

Attachment bodies are deliberately NOT persisted on the `Message`.
They live in storage and get inflated here, on the way to the model,
for two reasons:

  - `Message.content_blocks` is what the client renders. A 200 KB
    markdown body pasted in there renders as the user's own chat
    bubble and locks the tab up.
  - History is replayed in full on every turn and every tool loop.
    An unbounded body is re-sent each time, which is what pushed
    conversations past the per-turn token ceiling and bricked them.

So the budget is the point. Bodies are capped per file and in total
across the whole history, and the allowance is handed out newest-first
— the file the user just dropped is the one they're asking about, and
it wins over one from fifty turns ago. Anything that doesn't fit
travels as a filename reference so the model still knows it exists.

Images and PDFs are sent by Files API reference: uploaded once, then
carried as a `file_id`. The URL source form looked cheaper but pointed
at presigned, private, hourly-expiring storage URLs that Anthropic has
to fetch itself — when that fetch failed the call 400'd, and since the
block is re-inflated on every later turn the whole conversation stayed
dead. A file reference is a handle we own, stable across turns, so the
prompt cache actually hits.

Base64 remains the fallback for when the upload can't happen (no API
key, the Files beta unavailable, a transient failure). It is correct
but pays to re-read and re-encode the object on every turn, so it is
the second choice rather than the first.
"""

from __future__ import annotations

import base64
from typing import TYPE_CHECKING, Any, Iterable

from django.conf import settings

from apps.ai.framework.models.providers.anthropic_files import AnthropicFileStore
from apps.ai.utils import AttachmentContent
from apps.ai.framework.runner.extracted_block import ExtractedBlock

if TYPE_CHECKING:
    from apps.ai.models import Message, MessageAttachment


class AttachmentInflater:
    #: Per-file ceiling on inlined text (~16k tokens at 4 bytes/token).
    #: Extraction stores against the same number, so it is defined once
    #: in settings rather than restated on both sides and hoped over.
    MAX_FILE_TEXT_BYTES: int = settings.ATTACHMENT_EXTRACTION_MAX_BYTES

    #: Ceiling across every text attachment in one serialized history
    #: (~48k tokens). Handed out newest-first.
    MAX_TOTAL_TEXT_BYTES: int = 192 * 1024

    #: Caps on the *inline* fallback only. Anthropic rejects images
    #: over 5 MB base64-encoded and encoding adds ~33%, so the raw read
    #: is capped below that. A file sent by reference isn't bound by
    #: either — `AnthropicFileStore.MAX_UPLOAD_BYTES` governs there.
    MAX_IMAGE_BYTES: int = 3_500_000

    MAX_PDF_BYTES: int = 8 * 1024 * 1024

    #: How many image / PDF blocks one history may carry, newest-first.
    #: Each one is re-sent every turn, so an old screenshot shouldn't
    #: keep costing forever.
    MAX_MEDIA_BLOCKS: int = 8

    def __init__(self, file_store: AnthropicFileStore | None = None) -> None:
        self._files = file_store or AnthropicFileStore()
        self._text_allowance: dict[Any, int] = {}
        self._media_allowed: set[Any] = set()
        # Survives across `prepare()` calls so the tool loop's repeated
        # serializations don't re-download the same object from S3 eight
        # times in one turn.
        self._blocks: dict[tuple, list[dict[str, Any]]] = {}

    def shape(self, *, media: bool) -> str:
        """What attachments become for the model `prepare` was last told
        of: pictures by this store's file ids, or by name for a model
        that reads none."""
        return f"{'media' if media else 'names'}:{self._files.FILE_ID_FIELD}"

    def prepare(
        self,
        messages: 'Iterable[Message]',
        *,
        media: bool = True,
        files: AnthropicFileStore | None = None,
    ) -> None:
        """Allocate the budget over `messages` before any of them are
        serialized. Newest-first, so the most recent attachment gets
        the room.

        `media=False` is a text-only model: image and document blocks
        are not something it will decline politely, they're a 400 that
        poisons every later turn, because the block is re-inflated on
        each one. Those attachments travel as filename references so
        the model still knows a file was shared.

        `files` is the receiving provider's own file store: a file id
        means nothing to another vendor and 400s there. Without one, the
        store this inflater was built with."""
        if files is not None:
            self._files = files
        self._text_allowance = {}
        self._media_allowed = set()
        text_remaining = self.MAX_TOTAL_TEXT_BYTES
        media_remaining = self.MAX_MEDIA_BLOCKS if media else 0

        for message in reversed(list(messages)):
            for attachment in message.attachments.all():
                if AttachmentContent.is_media(attachment):
                    if media_remaining > 0:
                        self._media_allowed.add(attachment.pk)
                        media_remaining -= 1
                        continue
                    # No native slot — the model can't read this kind, or
                    # the media budget is spent. Its conversion is now the
                    # only way the file reaches the model at all, so it
                    # competes for the text budget rather than skipping.
                if not self._has_body(attachment):
                    continue
                wanted = min(
                    self._body_size(attachment) or self.MAX_FILE_TEXT_BYTES,
                    self.MAX_FILE_TEXT_BYTES,
                    text_remaining,
                )
                if wanted <= 0:
                    continue
                self._text_allowance[attachment.pk] = wanted
                text_remaining -= wanted

    @staticmethod
    def _has_body(attachment: 'MessageAttachment') -> bool:
        """Whether anything can be inlined as text — the file itself
        when it is text-shaped, or its conversion when it isn't."""
        return bool(
            AttachmentContent.is_text(attachment) or attachment.extracted_text
        )

    @staticmethod
    def _body_size(attachment: 'MessageAttachment') -> int:
        if attachment.extracted_text:
            return (
                attachment.extracted_bytes
                or len(attachment.extracted_text.encode('utf-8'))
            )
        return attachment.size

    def blocks_for(self, message: 'Message') -> list[dict[str, Any]]:
        """Every content block this message's attachments contribute."""
        out: list[dict[str, Any]] = []
        for attachment in message.attachments.all():
            out.extend(self._blocks_for_attachment(attachment))
        return out

    def _blocks_for_attachment(
        self, attachment: 'MessageAttachment',
    ) -> list[dict[str, Any]]:
        allowance = self._text_allowance.get(attachment.pk, 0)
        # Both budget decisions belong in the key. `media` is constant
        # for a turn today, so keying on allowance alone happens to
        # work — but a key that covers half the state its value depends
        # on is a trap for whoever changes that.
        key = (attachment.pk, allowance, attachment.pk in self._media_allowed, self._files.FILE_ID_FIELD)
        cached = self._blocks.get(key)
        if cached is not None:
            return cached
        blocks = self._build(attachment, allowance)
        self._blocks[key] = blocks
        return blocks

    def _build(
        self, attachment: 'MessageAttachment', allowance: int,
    ) -> list[dict[str, Any]]:
        media_type = AttachmentContent.image_media_type(attachment)
        if media_type:
            return self._media_blocks(
                attachment,
                block_type='image',
                media_type=media_type,
                limit=self.MAX_IMAGE_BYTES,
                allowance=allowance,
            )
        if AttachmentContent.is_pdf(attachment):
            return self._media_blocks(
                attachment,
                block_type='document',
                media_type='application/pdf',
                limit=self.MAX_PDF_BYTES,
                allowance=allowance,
            )
        if attachment.extracted_text:
            return self._extracted_blocks(attachment, allowance)
        if allowance > 0:
            return self._text_blocks(attachment, allowance)
        return [_reference(attachment)]

    def _media_blocks(
        self,
        attachment: 'MessageAttachment',
        *,
        block_type: str,
        media_type: str,
        limit: int,
        allowance: int,
    ) -> list[dict[str, Any]]:
        if attachment.pk not in self._media_allowed:
            return self._extracted_blocks(attachment, allowance)
        file_id = self._files.ensure_uploaded(attachment)
        if file_id:
            return [{
                'type': block_type,
                'source': {'type': 'file', 'file_id': file_id},
            }]
        # The native path's own dead ends stop at a reference rather
        # than the converted text: an attachment holding a media slot
        # was never allocated a text budget, so there is nothing to
        # spend on a conversion here.
        return self._inline_media_blocks(
            attachment, block_type=block_type, media_type=media_type,
            limit=limit,
        )

    @staticmethod
    def _extracted_blocks(
        attachment: 'MessageAttachment', allowance: int,
    ) -> list[dict[str, Any]]:
        """What a model that can't take the file natively receives: the
        text pulled out of it. Falls back to the filename reference when
        there is no conversion or the budget funded nothing — so a
        disabled or failed extraction behaves exactly as before it
        existed."""
        if allowance > 0 and attachment.extracted_text:
            return [ExtractedBlock(attachment, allowance).build()]
        return [_reference(attachment)]

    @staticmethod
    def _inline_media_blocks(
        attachment: 'MessageAttachment',
        *,
        block_type: str,
        media_type: str,
        limit: int,
    ) -> list[dict[str, Any]]:
        """Fallback for when the file couldn't be uploaded. Tighter
        limits apply here — these bytes ride along on every request."""
        if attachment.size and attachment.size > limit:
            return [_reference(attachment, note='too large to send')]
        # Read one byte past the ceiling: a row whose `size` was never
        # populated still can't smuggle an oversized body through.
        raw = AttachmentContent.read_bytes(attachment, limit + 1)
        if not raw:
            return [_reference(attachment, note='could not be read')]
        if len(raw) > limit:
            return [_reference(attachment, note='too large to send')]
        return [{
            'type': block_type,
            'source': {
                'type': 'base64',
                'media_type': media_type,
                'data': base64.b64encode(raw).decode('ascii'),
            },
        }]

    @staticmethod
    def _text_blocks(
        attachment: 'MessageAttachment', allowance: int,
    ) -> list[dict[str, Any]]:
        body = AttachmentContent.read_text(attachment, allowance)
        if body is None:
            return [_reference(attachment, note='could not be read')]
        name = attachment.original_name or 'attachment'
        truncated = bool(attachment.size and attachment.size > allowance)
        suffix = (
            f'\n\n[truncated — showing the first {allowance:,} bytes of '
            f'{attachment.size:,}]'
            if truncated else ''
        )
        return [{
            'type': 'text',
            'text': f'<file name="{name}">\n{body}{suffix}\n</file>',
        }]


def _reference(
    attachment: 'MessageAttachment', *, note: str = '',
) -> dict[str, Any]:
    """A one-line stand-in for an attachment whose body isn't going in
    the request. The model needs to know it exists — it can ask about
    it, and it shouldn't answer as if nothing was shared."""
    name = attachment.original_name or 'attachment'
    detail = f' — {note}' if note else ''
    return {'type': 'text', 'text': f'[attached file: {name}{detail}]'}
