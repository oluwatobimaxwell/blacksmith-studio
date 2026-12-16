"""Typed result of one summarization call."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SummaryDraft:
    shipped: str
    blocked: str
    next_up: str
