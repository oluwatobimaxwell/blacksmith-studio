"""`ExtractorRouter` — which reader, if any, takes an attachment.

Text-shaped files are skipped outright: they already reach the model
verbatim through the runner's text budget, and converting them would
replace working behaviour with a round trip.

Office documents convert with their structure intact; PDFs give up
their text but not their layout. Both beat the filename reference they
replace, and the block the model receives says which of the two it is
holding.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Sequence

from apps.ai.utils import AttachmentContent
from apps.ai.extraction.base import Extractor
from apps.ai.extraction.office import OfficeDocumentExtractor
from apps.ai.extraction.pdf import PdfTextExtractor

if TYPE_CHECKING:
    from apps.ai.models import MessageAttachment


class ExtractorRouter:
    def __init__(self, extractors: Sequence[Extractor] | None = None) -> None:
        self._extractors = list(
            extractors if extractors is not None else self._defaults()
        )

    def route(self, attachment: 'MessageAttachment') -> Extractor | None:
        """The reader for `attachment`, or `None` when nothing can read
        it — in which case the caller degrades to a reference."""
        if AttachmentContent.is_text(attachment):
            return None
        return next(
            (e for e in self._extractors if e.handles(attachment)), None,
        )

    @staticmethod
    def _defaults() -> list[Extractor]:
        return [OfficeDocumentExtractor(), PdfTextExtractor()]
