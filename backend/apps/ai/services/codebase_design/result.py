"""`DesignResult` — one design as the sidecar returned it.

The model is the contract: its JSON schema is what the sidecar is held
to, and `of` is the same shape read back. The canvas limits are the
validator's, so a design that fits the schema fits the canvas.
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from apps.ai.framework.canvas import (
    MAX_CANVAS_WIDTH,
    MAX_HTML_CHARS,
    MAX_SUMMARY_CHARS,
    MAX_TITLE_CHARS,
    MIN_CANVAS_WIDTH,
)

__all__ = ['DesignResult']


class DesignResult(BaseModel):
    model_config = ConfigDict(extra='ignore', frozen=True)

    title: str = Field(max_length=MAX_TITLE_CHARS)
    summary: str = Field(max_length=MAX_SUMMARY_CHARS)
    html: str = Field(max_length=MAX_HTML_CHARS)
    width: int = Field(ge=MIN_CANVAS_WIDTH, le=MAX_CANVAS_WIDTH)
    reply: str = Field(max_length=400)

    @classmethod
    def of(cls, structured: Any) -> 'DesignResult | None':
        """Typed, or None when the payload is not a design at all —
        an absent or malformed answer, not a bad canvas, which is
        `CanvasValidator`'s question."""
        try:
            return cls.model_validate(structured)
        except ValidationError:
            return None
