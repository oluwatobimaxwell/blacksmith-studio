"""`PreviewStep` — one step `use_preview` takes on a preview: go to a path, click, type, press a key, or wait for text."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

__all__ = ['PreviewStep']


class PreviewStep(BaseModel):
    do: Literal['go', 'click', 'type', 'press', 'wait']
    target: str = Field(default='', max_length=300)
    text: str = Field(default='', max_length=2000)
