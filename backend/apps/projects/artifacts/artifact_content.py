"""`ArtifactContent` — what a document of a type keeps, once its type has taken it."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from apps.projects.artifacts.stored_file import StoredFile

__all__ = ['ArtifactContent']


@dataclass(frozen=True)
class ArtifactContent:
    body: str
    origin: str
    content: dict[str, Any] = field(default_factory=dict)
    #: The file the document keeps from now on; None leaves its file as it is.
    file: StoredFile | None = None

    def fields(self) -> dict[str, Any]:
        """What the document's row takes of it."""
        fields: dict[str, Any] = {'body': self.body, 'content': self.content, 'content_origin': self.origin}
        if self.file is not None:
            fields |= {
                'file': self.file.key,
                'original_name': self.file.name,
                'content_type': self.file.content_type,
                'size': self.file.size,
            }
        return fields
