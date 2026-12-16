"""`ExtractionResult` — what an `Extractor` hands back.

Failure is a value here, never an exception. Extraction runs inside a
send-message request; a raised error would take down a turn that would
otherwise have degraded gracefully to a filename reference.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ExtractionResult:
    text: str = ''
    truncated: bool = False
    error: str = ''

    @property
    def ok(self) -> bool:
        return bool(self.text.strip()) and not self.error

    @classmethod
    def failed(cls, error: str) -> 'ExtractionResult':
        return cls(error=error)

    @classmethod
    def empty(cls) -> 'ExtractionResult':
        return cls()
