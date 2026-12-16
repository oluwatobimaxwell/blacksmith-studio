"""`PdfTextExtractor` — a PDF's text layer, page by page.

No structure comes back, and none is invented. A PDF stores positioned
glyphs, not headings and tables, so recovering markdown from one takes
a layout model — a decision about image weight or licensing that hasn't
been made. What this does is get the document's *words* to the model in
reading order, which is the difference between an agent that can answer
about an attached spec and one that can only see its filename.

`pypdf` rather than MarkItDown's PDF path, for a specific reason
measured on the same file: MarkItDown returns a table's values in a
separate block from its rows, so `staging 2 / production 6` arrives as
`staging production` then `2 6`. That doesn't merely lose the table, it
invites the model to pair the wrong value with the wrong row. `pypdf`
keeps each row's cells together.

A scan has no text layer and comes back `empty()`, which the block
layer turns back into the filename reference it would have had.
"""

from __future__ import annotations

import io
import logging
from typing import TYPE_CHECKING, ClassVar

from django.conf import settings

from apps.ai.utils import AttachmentContent
from apps.ai.extraction.base import Extractor
from apps.ai.extraction.result import ExtractionResult

if TYPE_CHECKING:
    from apps.ai.models import MessageAttachment

logger = logging.getLogger('apps.ai.extraction.pdf')


class PdfTextExtractor(Extractor):
    MODULE: ClassVar[str] = 'pypdf'

    #: Below this, whatever came back is page furniture — a header, a
    #: page number stamped on a scan — not a document body.
    MIN_MEANINGFUL_CHARS: ClassVar[int] = 32

    #: `%PDF-` — the header every PDF opens with. Guards against a
    #: renamed file the way the ZIP check guards Office documents.
    MAGIC: ClassVar[bytes] = b'%PDF-'

    def handles(self, attachment: 'MessageAttachment') -> bool:
        return AttachmentContent.is_pdf(attachment) and self.available()

    def extract(self, attachment: 'MessageAttachment') -> ExtractionResult:
        if (attachment.size or 0) > self.MAX_READ_BYTES:
            return ExtractionResult.failed('pdf is too large to read')

        raw = AttachmentContent.read_bytes(attachment, self.MAX_READ_BYTES)
        if not raw:
            return ExtractionResult.failed('pdf could not be read')
        # Only the head is inspected — `lstrip()` on the whole buffer
        # would copy up to 21 MB to look at five bytes.
        if not raw[:64].lstrip().startswith(self.MAGIC):
            return ExtractionResult.failed('not a valid pdf')
        try:
            return self._read(raw)
        except Exception:
            logger.exception('pdf text extraction failed')
            return ExtractionResult.failed('pdf could not be parsed')

    def _read(self, raw: bytes) -> ExtractionResult:
        from pypdf import PdfReader

        # Pages are read until the stored ceiling is reached rather than
        # to a page count: the budget is what actually bounds this, and
        # a page limit would be a second number to keep in step with it.
        limit = int(settings.ATTACHMENT_EXTRACTION_MAX_BYTES)
        reader = PdfReader(io.BytesIO(raw))
        pages: list[str] = []
        length = 0
        truncated = False

        for index, page in enumerate(reader.pages):
            rendered = self._page(page, index)
            if not rendered:
                continue
            pages.append(rendered)
            # Bytes, not characters: the ceiling this is spending
            # against is a byte budget, and a non-Latin document would
            # otherwise read past it and have the surplus thrown away.
            length += len(rendered.encode('utf-8'))
            if length >= limit:
                truncated = index + 1 < len(reader.pages)
                break

        body = '\n\n'.join(pages).strip()
        if len(body) < self.MIN_MEANINGFUL_CHARS:
            return ExtractionResult.empty()
        return ExtractionResult(text=body, truncated=truncated)

    @staticmethod
    def _page(page: object, index: int) -> str:
        text = (getattr(page, 'extract_text', lambda: '')() or '').strip()
        if not text:
            return ''
        return f'<!-- page {index + 1} -->\n{text}'
