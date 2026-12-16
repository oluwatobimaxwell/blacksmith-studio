"""`Extractor` — the one interface every reader implements.

`handles()` answers "is this mine", and answers it honestly: a reader
whose backing library isn't installed reports `False` rather than
accepting the attachment and failing later. That keeps selection in
`ExtractorRouter` and out of every call site.
"""

from __future__ import annotations

import importlib.util
from abc import ABC, abstractmethod
from typing import TYPE_CHECKING, ClassVar

from apps.ai.serializers.message import SendMessageInputSerializer
from apps.ai.extraction.result import ExtractionResult

if TYPE_CHECKING:
    from apps.ai.models import MessageAttachment


class Extractor(ABC):
    #: Ceiling on a single read out of storage. Derived from the upload
    #: cap rather than restated, so raising that cap can't quietly leave
    #: extraction clipping large documents into half a `<document>`
    #: block that reads as whole.
    MAX_READ_BYTES: ClassVar[int] = (
        SendMessageInputSerializer.MAX_ATTACHMENT_BYTES + 1024 * 1024
    )

    #: Import name of the library this reader needs, checked by
    #: `available()`. Subclasses that need no library leave it empty.
    MODULE: ClassVar[str] = ''

    @abstractmethod
    def handles(self, attachment: 'MessageAttachment') -> bool:
        """Whether this reader can and should read `attachment`."""

    @abstractmethod
    def extract(self, attachment: 'MessageAttachment') -> ExtractionResult:
        """Read the attachment. Never raises — failures come back as
        `ExtractionResult.failed(...)`."""

    @classmethod
    def available(cls) -> bool:
        if not cls.MODULE:
            return True
        return importlib.util.find_spec(cls.MODULE) is not None
