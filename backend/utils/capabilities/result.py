"""`CapabilityResult` — the outcome of a single capability check.

Every capability evaluation returns one of these instead of a bare
`bool`. The `reason` slot carries a short, user-facing explanation of
*why* a denial happened — good for tooltips ("this row is disabled
because…"), 403 response bodies, and log lines. Allows are silent
(empty `reason`); the fact that they succeed is the whole message.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True, slots=True)
class CapabilityResult:
    state: bool
    reason: str = ''
    #: What enforcing a denial raises, when it means more than "not
    #: allowed": a plan without the feature is a 402, not a 403. Never
    #: sent to the client.
    error: Exception | None = field(default=None, compare=False, repr=False)

    @classmethod
    def allow(cls) -> 'CapabilityResult':
        return cls(state=True, reason='')

    @classmethod
    def deny(cls, reason: str, *, error: Exception | None = None) -> 'CapabilityResult':
        return cls(state=False, reason=reason, error=error)

    def __bool__(self) -> bool:
        """`if result: ...` reads naturally — evaluates to the allow /
        deny state."""
        return self.state

    def to_dict(self) -> dict[str, bool | str]:
        """JSON-friendly shape emitted verbatim to the FE — the same
        keys the frontend `useOrgCapabilities` hook expects."""
        return {'state': self.state, 'reason': self.reason}
