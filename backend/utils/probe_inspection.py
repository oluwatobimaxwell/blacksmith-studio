from __future__ import annotations

from dataclasses import dataclass

from utils.probe_result import ProbeResult

__all__ = ['ProbeInspection']


@dataclass(frozen=True)
class ProbeInspection:
    """A verdict on one hop: an address to dial, or why not."""

    ip: str = ''
    refusal: ProbeResult | None = None

    @classmethod
    def no(cls, reason: str) -> ProbeInspection:
        return cls(
            refusal=ProbeResult(ok=False, status=None, reason=reason),
        )
