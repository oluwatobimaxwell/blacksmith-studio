"""`SandboxModelAccess` — a sandbox's runs reaching the model, one grant each."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from apps.sandboxes.services.model_gate.grants import ModelGrants, OpenModelGrant
from apps.sandboxes.services.model_gate.meter import ModelMeter

if TYPE_CHECKING:
    from apps.ai.framework.models.usage_scope import UsageScope

    from apps.sandboxes.models import Sandbox

__all__ = ['SandboxModelAccess']

logger = logging.getLogger(__name__)


class SandboxModelAccess:
    """The `ModelAccess` a sandbox's agent client is given.

    A grant per run, carrying who pays. When the run ends its grant is
    revoked and what went through it is billed with the run's own
    account, so a run's cost is what the gate counted rather than what
    the sidecar reported.
    """

    def __init__(
        self,
        sandbox: 'Sandbox',
        *,
        grants: ModelGrants | None = None,
        meter: ModelMeter | None = None,
    ) -> None:
        self._sandbox = sandbox
        self._grants = grants or ModelGrants()
        self._meter = meter or ModelMeter()

    def open(self, *, scope: 'UsageScope | None', kind: str) -> OpenModelGrant:
        return self._grants.open(sandbox=self._sandbox, scope=scope, kind=kind)

    def settle(self, lease: OpenModelGrant) -> None:
        """Bill what has gone through so far, keeping the grant open: a chat
        session pays reply by reply rather than all at once when it ends."""
        try:
            self._meter.settle(lease.grant, scope=lease.scope)
        except Exception:
            logger.exception('model gate: could not settle grant %s as a reply ended', lease.grant.pk)

    def close(self, lease: OpenModelGrant) -> None:
        try:
            self._grants.revoke(lease.grant)
            self._meter.settle(lease.grant, scope=lease.scope)
        except Exception:
            # The reconciler bills what this could not, without the run's
            # own account.
            logger.exception('model gate: could not settle grant %s as its run ended', lease.grant.pk)
