"""`ToolArguments` — what every studio tool's `Arguments` model builds on: a call with a key the tool does not take is
refused rather than ignored."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict

__all__ = ['ToolArguments']


class ToolArguments(BaseModel):
    model_config = ConfigDict(extra='forbid')
