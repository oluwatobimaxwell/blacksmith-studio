"""`ArtifactWriter` — who writes an artifact and in which project: what a type checks a file it takes against."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['ArtifactWriter']


@dataclass(frozen=True)
class ArtifactWriter:
    #: The person, or the person an agent works for; None for a write made on the server alone.
    user: Any
    project: Any
    #: Whether the write is made on the server, which alone writes a file's bytes to storage itself: the app and a
    #: sandbox put theirs there and send the upload.
    is_server: bool = False
