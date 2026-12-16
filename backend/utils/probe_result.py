from __future__ import annotations

from dataclasses import dataclass, field
from typing import Mapping

__all__ = ['ProbeResult']


@dataclass(frozen=True)
class ProbeResult:
    """What happened when we asked. `status` is `None` when nothing
    answered at all — a refusal, a timeout, a name that does not
    resolve."""

    ok: bool
    status: int | None
    #: Said to the apprentice, so it names what to fix rather than
    #: what went wrong internally.
    reason: str = ''
    #: The final answer's headers, lower-cased; empty when nothing answered.
    headers: Mapping[str, str] = field(default_factory=dict)
