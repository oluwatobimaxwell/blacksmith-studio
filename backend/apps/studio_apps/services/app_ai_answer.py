"""`AppAiAnswer`: what Studio's AI gateway answered an app's model call with."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['AppAiAnswer']


@dataclass(frozen=True)
class AppAiAnswer:
    text: str
    #: Why the model stopped: it was done (`end_turn`), or ran out of room (`max_tokens`).
    stop_reason: str
    input_tokens: int
    output_tokens: int
