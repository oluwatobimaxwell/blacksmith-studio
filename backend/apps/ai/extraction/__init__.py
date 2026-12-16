"""Attachment extraction — a file a model can't open becomes markdown
before the runner serializes history.

Word, PowerPoint and Excel convert with their structure intact, because
OOXML records it; nothing here infers a heading from how something
looks. PDFs give up their text but not their layout, and say so. All of
it runs in-process — no vendor, no API key, no per-file cost.

The public surface is `ExtractorRouter` (which reader applies) and
`ExtractionResult` (what it returns). Callers orchestrate through
`AttachmentExtractionService`; nothing outside this package should
instantiate an `Extractor` directly.
"""

from .base import Extractor
from .office import OfficeDocumentExtractor
from .pdf import PdfTextExtractor
from .result import ExtractionResult
from .router import ExtractorRouter

__all__ = [
    'ExtractionResult',
    'Extractor',
    'ExtractorRouter',
    'OfficeDocumentExtractor',
    'PdfTextExtractor',
]
