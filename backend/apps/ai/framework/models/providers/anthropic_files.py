"""`AnthropicFileStore` — upload an attachment to Anthropic once, then
reference it by id forever.

Sending an image or PDF inline means re-reading it out of S3 and
re-encoding it as base64 on every turn of every tool loop. The Files
API turns that into a one-time cost: upload returns a `file_id` we
persist on the row, and every later request carries the id instead of
the bytes. Uploads and deletes are free; only the content the model
actually reads is billed.

The upload is lazy — it happens the first time an attachment is
actually sent to a model, not when the user posts it. Files that never
reach a model (out of budget, unreadable, a kind we don't send) never
cost an upload, and rows written before this existed are backfilled
the first time they're used.

Every failure path returns `''` so the caller falls back to inlining
the bytes. A file store that is down must not take the turn down too.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from utils.instance import InstanceValues

if TYPE_CHECKING:
    from apps.ai.models import MessageAttachment

logger = logging.getLogger(__name__)

#: Required on the upload *and* on every request that references the
#: resulting file id. Missing it on either half is a 400.
FILES_BETA = 'files-api-2025-04-14'


class AnthropicFileStore:
    #: The `MessageAttachment` column holding this vendor's file id. A
    #: file id means nothing to another vendor, so each has its own.
    FILE_ID_FIELD = 'anthropic_file_id'
    #: The setting holding the vendor's key, and its endpoint (None is Anthropic's own).
    API_KEY_SETTING = 'ANTHROPIC_API_KEY'
    BASE_URL: str | None = None

    #: The API's own ceiling is far higher (500 MB); this is ours. An
    #: attachment past it is referenced by name rather than uploaded —
    #: the model would pay for it on every turn of the conversation.
    MAX_UPLOAD_BYTES: int = 32 * 1024 * 1024

    def __init__(self, client: Any | None = None) -> None:
        self._client = client
        self._resolved = client is not None

    def ensure_uploaded(self, attachment: 'MessageAttachment') -> str:
        """This attachment's Anthropic file id, uploading it on first
        use. Returns `''` when the file can't be uploaded — the caller
        is expected to fall back to inlining."""
        existing = (getattr(attachment, self.FILE_ID_FIELD) or '').strip()
        if existing:
            return existing
        if attachment.size and attachment.size > self.MAX_UPLOAD_BYTES:
            return ''
        client = self._get_client()
        if client is None:
            return ''
        file_id = self._upload(client, attachment)
        if not file_id:
            return ''
        self._persist(attachment, file_id)
        return file_id

    def delete(self, file_id: str) -> bool:
        """Drop an uploaded file from Anthropic. Best effort: a failure
        here leaves a file we no longer reference, which costs storage
        and nothing else — never worth failing the caller over."""
        file_id = (file_id or '').strip()
        if not file_id:
            return False
        client = self._get_client()
        if client is None:
            return False
        try:
            client.beta.files.delete(file_id, betas=[FILES_BETA])
        except Exception:
            logger.warning(
                'anthropic files: delete failed for file_id=%s',
                file_id, exc_info=True,
            )
            return False
        return True

    @staticmethod
    def _upload(client: Any, attachment: 'MessageAttachment') -> str:
        name = attachment.original_name or 'attachment'
        content_type = attachment.content_type or 'application/octet-stream'
        try:
            with attachment.file.open('rb') as handle:
                uploaded = client.beta.files.upload(
                    file=(name, handle, content_type),
                    betas=[FILES_BETA],
                )
        except Exception:
            logger.warning(
                'anthropic files: upload failed for attachment=%s',
                attachment.pk, exc_info=True,
            )
            return ''
        return getattr(uploaded, 'id', '') or ''

    def _persist(self, attachment: 'MessageAttachment', file_id: str) -> None:
        from apps.ai.models import MessageAttachment

        setattr(attachment, self.FILE_ID_FIELD, file_id)
        MessageAttachment.objects.filter(pk=attachment.pk).update(
            **{self.FILE_ID_FIELD: file_id},
        )

    def _get_client(self) -> Any | None:
        """Build the client on first use and remember the outcome —
        including a failure, so a missing API key doesn't retry per
        attachment per turn."""
        if self._resolved:
            return self._client
        self._resolved = True
        try:
            self._client = self._build_client()
        except Exception:
            logger.warning(
                'anthropic files: client unavailable', exc_info=True,
            )
            self._client = None
        return self._client

    def _build_client(self) -> Any | None:
        api_key = InstanceValues.get(self.API_KEY_SETTING)
        if not api_key:
            return None
        from anthropic import Anthropic

        return Anthropic(api_key=api_key, base_url=self.BASE_URL)
