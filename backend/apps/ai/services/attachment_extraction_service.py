"""`AttachmentExtractionService` — run the reader and persist what it found.

Called from the send-message path, before the runner serializes
history, because the turn that needs the file is the one the user
attached it to. A background job would hand the model a filename on
exactly the turn that asked about the contents.

The contract that makes this safe to switch on: **extraction never
raises into a turn.** Timeout, missing library, malformed document —
each is caught, stamped on the row, and left to degrade to the filename
reference the runner already produces. Worst case is today's behaviour
plus a log line.

Conversion happens on worker threads; the writes do not. Django holds
connections thread-locally and nothing closes one opened off-request,
so persisting from the pool would leave a connection per worker behind
— against a transaction-pooling PgBouncer that is exactly the file
descriptor pressure the pool exists to avoid.
"""

from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeout
from typing import ClassVar, Sequence

from django.conf import settings

from apps.ai.extraction import ExtractionResult, ExtractorRouter
from apps.ai.models import ExtractionStatus, MessageAttachment
from apps.ai.utils import AttachmentContent

logger = logging.getLogger('apps.ai.services.attachment_extraction')

#: Columns `_apply` writes, in one place so the in-memory assignment and
#: the bulk write can't fall out of step.
_PERSISTED = (
    'extracted_text',
    'extracted_bytes',
    'extraction_truncated',
    'extraction_status',
)


class AttachmentExtractionService:
    #: Concurrent conversions for one message. Attachments are capped at
    #: 10 per message upstream; four at a time keeps a burst off the
    #: worker without serialising a multi-file drop.
    MAX_WORKERS: ClassVar[int] = 4

    def __init__(self, router: ExtractorRouter | None = None) -> None:
        self._router = router or ExtractorRouter()

    @property
    def enabled(self) -> bool:
        return bool(getattr(settings, 'ATTACHMENT_EXTRACTION_ENABLED', False))

    def extract_many(self, attachments: Sequence[MessageAttachment]) -> None:
        """Convert each attachment concurrently, then write them all in
        one query on the calling thread."""
        pending = [a for a in attachments if not self._already_done(a)]
        if not pending:
            return
        with ThreadPoolExecutor(
            max_workers=min(self.MAX_WORKERS, len(pending)),
        ) as pool:
            results = list(pool.map(self._convert, pending))

        for attachment, result in zip(pending, results):
            self._apply(attachment, result)
        MessageAttachment.objects.bulk_update(pending, list(_PERSISTED))

    def extract(self, attachment: MessageAttachment) -> ExtractionResult:
        """Convert one attachment and stamp the outcome on its row."""
        if self._already_done(attachment):
            # Nothing to do, and nothing to write: persisting an empty
            # result here would erase good markdown on a second pass.
            return ExtractionResult(text=attachment.extracted_text)

        result = self._convert(attachment)
        self._apply(attachment, result)
        MessageAttachment.objects.filter(pk=attachment.pk).update(
            **{field: getattr(attachment, field) for field in _PERSISTED}
        )
        return result

    def _convert(self, attachment: MessageAttachment) -> ExtractionResult:
        """Read the attachment, bounded by the timeout. Touches no DB —
        this runs on a pool thread."""
        extractor = self._router.route(attachment) if self.enabled else None
        if extractor is None:
            return ExtractionResult.empty()

        timeout = float(
            getattr(settings, 'ATTACHMENT_EXTRACTION_TIMEOUT', 8) or 8,
        )
        # A dedicated executor rather than a shared one: `result(timeout)`
        # abandons the wait, not the work, and a pool that outlived the
        # call would accumulate threads still converting dead documents.
        pool = ThreadPoolExecutor(max_workers=1)
        try:
            return pool.submit(extractor.extract, attachment).result(timeout)
        except FutureTimeout:
            logger.warning(
                'attachment extraction timed out after %.1fs (attachment=%s)',
                timeout, attachment.pk,
            )
            return ExtractionResult.failed('extraction timed out')
        except Exception:
            logger.exception(
                'attachment extraction crashed (attachment=%s)', attachment.pk,
            )
            return ExtractionResult.failed('extraction failed')
        finally:
            pool.shutdown(wait=False)

    def _skipped(self, attachment: MessageAttachment) -> bool:
        return not self.enabled or self._router.route(attachment) is None

    @staticmethod
    def _already_done(attachment: MessageAttachment) -> bool:
        return bool(attachment.extracted_text)

    def _apply(
        self, attachment: MessageAttachment, result: ExtractionResult,
    ) -> None:
        """Set the outcome on the instance. Writing it is the caller's
        job, so this stays safe to call from a pool thread."""
        limit = int(settings.ATTACHMENT_EXTRACTION_MAX_BYTES)
        text, byte_length, clipped = AttachmentContent.clip_utf8(result.text, limit)

        if self._skipped(attachment):
            status = ExtractionStatus.SKIPPED
        elif result.ok:
            status = ExtractionStatus.SUCCEEDED
        else:
            status = ExtractionStatus.FAILED

        attachment.extracted_text = text
        attachment.extracted_bytes = byte_length
        attachment.extraction_truncated = clipped or result.truncated
        attachment.extraction_status = status
