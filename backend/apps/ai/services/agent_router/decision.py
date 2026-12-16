from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum


class RoutingVia(StrEnum):
    EXPLICIT = 'explicit'
    SINGLE_CANDIDATE = 'single'
    MENTION = 'mention'
    NAME_MATCH = 'name_match'
    LLM = 'llm'
    SPECIAL_EXIT = 'special_exit'
    UNROUTABLE = 'unroutable'


@dataclass(frozen=True)
class RoutingDecision:
    slug: str | None
    via: RoutingVia
    confidence: float = 1.0
    reason: str = ''

    @classmethod
    def unroutable(cls, reason: str = '') -> 'RoutingDecision':
        return cls(slug=None, via=RoutingVia.UNROUTABLE, confidence=0.0, reason=reason)
