"""`ExtractedBlock` — a converted document as one content block.

The block names the file, its real type, and — when the conversion was
lossy — says so. That is deliberately not an instruction to pretend a
`.docx` arrived: the content *is* the document's content, so nothing
has to be coached for the model to treat it as one, and when someone
asks about a chart the conversion dropped, the model still has what it
needs to say so rather than invent it.

`structure="flat"` earns its place on PDFs. Their text comes back
linearised, so a two-column table can arrive as `EnvironmentReplicas`
and adjacent columns can read as one field. A model told the layout
wasn't preserved hedges on that; one told nothing reads it as fact.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.ai.utils import AttachmentContent

if TYPE_CHECKING:
    from apps.ai.models import MessageAttachment


class ExtractedBlock:
    def __init__(self, attachment: 'MessageAttachment', allowance: int) -> None:
        self._attachment = attachment
        self._allowance = max(0, allowance)
        self._kind = AttachmentContent.document_kind(attachment)
        self._flat = self._kind == 'pdf'

    def build(self) -> dict[str, Any]:
        body, clipped = self._body()
        return {
            'type': 'text',
            'text': (
                f'<document {self._attributes()}>\n'
                f'{body}{self._note(clipped)}\n'
                f'</document>'
            ),
        }

    def _attributes(self) -> str:
        name = self._attachment.original_name or 'attachment'
        parts = [f'name="{name}"', f'type="{self._kind}"']
        if self._flat:
            parts.append('structure="flat"')
        return ' '.join(parts)

    def _body(self) -> tuple[str, bool]:
        """The stored text, trimmed to what the budget funded. Slicing
        the encoded form keeps the ceiling honest for non-ASCII
        documents, where one character is several bytes."""
        text = self._attachment.extracted_text or ''
        stored = self._attachment.extracted_bytes or 0
        if stored and stored <= self._allowance:
            return text, False
        clipped, _, was_clipped = AttachmentContent.clip_utf8(text, self._allowance)
        return clipped, was_clipped

    def _note(self, clipped: bool) -> str:
        notes = []
        if self._flat:
            notes.append(
                'Layout was not preserved; tables and columns may read '
                'as run-together text.'
            )
        if clipped or self._attachment.extraction_truncated:
            notes.append('This document was truncated to fit the context budget.')
        return f'\n\n[{" ".join(notes)}]' if notes else ''
