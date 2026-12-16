"""`ToolImage` — a picture a tool answers with, for the agent to look at: its bytes in base64, and their type."""

from __future__ import annotations

import base64
from dataclasses import dataclass
from typing import Any

__all__ = ['ToolImage']


@dataclass(frozen=True)
class ToolImage:
    media_type: str
    data: str

    @classmethod
    def png(cls, raw: bytes) -> ToolImage:
        return cls('image/png', base64.b64encode(raw).decode('ascii'))

    def to_wire(self) -> dict[str, Any]:
        """The picture as a tool answer carries it, beside its words."""
        return {'type': 'image', 'media_type': self.media_type, 'data': self.data}
