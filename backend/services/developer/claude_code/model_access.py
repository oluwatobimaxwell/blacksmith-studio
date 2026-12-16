"""`ModelAccess` — how an agent with no credential reaches the model."""

from __future__ import annotations

from typing import TYPE_CHECKING, Protocol

if TYPE_CHECKING:
    from apps.ai.framework.models.usage_scope import UsageScope

__all__ = ['ModelAccess', 'ModelLease']


class ModelLease(Protocol):
    """Where one run sends its model requests, and the token it sends
    them with in place of a credential."""

    url: str
    token: str


class ModelAccess(Protocol):
    """One lease per run. `open` records who pays for what the run sends;
    `close` ends the lease and bills what went through it. Whatever
    reached the model on it is metered, whoever sent it, so a run's bill
    no longer rests on what the sidecar reports.

    `settle` bills what has gone through so far and keeps the lease
    open, for a session answering message after message.

    `settle` and `close` never raise: they run while, or after, a run is
    working, which a billing error must not stop."""

    def open(self, *, scope: 'UsageScope | None', kind: str) -> ModelLease: ...

    def settle(self, lease: ModelLease) -> None: ...

    def close(self, lease: ModelLease) -> None: ...
