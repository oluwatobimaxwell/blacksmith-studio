"""`OfficeDocumentExtractor` — Word, PowerPoint and Excel as markdown.

Nothing here is inferred. An OOXML file stores its own structure —
`<w:pStyle w:val="Heading1"/>`, `<w:tbl>`, a list numbering reference —
so MarkItDown reads headings, lists and tables out rather than guessing
at them from typography. That is the whole reason these formats are
worth converting and a PDF is a different problem: a PDF records
positioned glyphs and no structure at all, so its text comes out flat
whichever library reads it.

Only the binary formats are claimed. `.csv`, `.html` and friends are
already classified as text upstream and inlined verbatim, and taking
them here would change working behaviour for no gain.
"""

from __future__ import annotations

import io
import logging
import zipfile
import threading
from typing import TYPE_CHECKING, Any, ClassVar

from apps.ai.utils import AttachmentContent
from apps.ai.extraction.base import Extractor
from apps.ai.extraction.result import ExtractionResult

if TYPE_CHECKING:
    from apps.ai.models import MessageAttachment

logger = logging.getLogger('apps.ai.extraction.office')


class OfficeDocumentExtractor(Extractor):
    MODULE: ClassVar[str] = 'markitdown'

    #: Process-level, not per-instance. Constructing MarkItDown loads
    #: Magika's ONNX model, scans PATH for exiftool and registers every
    #: converter — hundreds of milliseconds. A new `AgentService` is
    #: built per request, so an instance-level memo would be rebuilt on
    #: every message that carries a document.
    _converter: ClassVar[Any] = None
    _converter_lock: ClassVar[threading.Lock] = threading.Lock()

    def handles(self, attachment: 'MessageAttachment') -> bool:
        return bool(AttachmentContent.ooxml_suffix(attachment)) and self.available()

    def extract(self, attachment: 'MessageAttachment') -> ExtractionResult:
        suffix = AttachmentContent.ooxml_suffix(attachment)
        if not suffix:
            return ExtractionResult.failed('not an office document')

        if (attachment.size or 0) > self.MAX_READ_BYTES:
            return ExtractionResult.failed('document is too large to convert')

        raw = AttachmentContent.read_bytes(attachment, self.MAX_READ_BYTES)
        if not raw:
            return ExtractionResult.failed('document could not be read')
        stream = io.BytesIO(raw)
        if not self._is_ooxml(stream):
            # Handed bytes that aren't an Office file, MarkItDown falls
            # back to a text converter and succeeds: junk comes back as
            # its own bytes, and unreadable binary as the literal string
            # "None". Either would reach the model inside a
            # `<document>` block presenting it as the file's contents.
            return ExtractionResult.failed('not a valid office document')

        try:
            text = self._convert(stream, suffix)
        except Exception:
            logger.exception('office conversion failed (%s)', suffix)
            return ExtractionResult.failed('document could not be converted')

        if not text.strip():
            return ExtractionResult.empty()
        return ExtractionResult(text=text.strip())

    def _convert(self, stream: io.BytesIO, suffix: str) -> str:
        # `file_extension` is passed explicitly so the converter is
        # chosen from what we already know, rather than re-sniffed from
        # the bytes on every call.
        stream.seek(0)
        result = self._markitdown().convert_stream(stream, file_extension=suffix)
        return getattr(result, 'text_content', '') or ''

    @classmethod
    def _markitdown(cls) -> Any:
        if cls._converter is None:
            with cls._converter_lock:
                if cls._converter is None:
                    from markitdown import MarkItDown

                    cls._converter = MarkItDown(enable_plugins=False)
        return cls._converter

    @staticmethod
    def _is_ooxml(stream: io.BytesIO) -> bool:
        """Every OOXML format is a ZIP container by specification, so
        this rejects a renamed or truncated file exactly rather than by
        guessing at its contents."""
        try:
            stream.seek(0)
            return zipfile.is_zipfile(stream)
        except Exception:
            return False
