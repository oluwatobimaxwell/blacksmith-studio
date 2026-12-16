"""`ModelGrants` — making and finding a run's model grant."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

from utils.instance import InstanceValues

from apps.sandboxes.models import ModelGrant
from apps.sandboxes.services.grant_store import GrantStore

if TYPE_CHECKING:
    from apps.ai.framework.models.usage_scope import UsageScope

    from apps.sandboxes.models import Sandbox

__all__ = ['ModelGrants', 'OpenModelGrant']


@dataclass(frozen=True)
class OpenModelGrant:
    """A run's lease on the model: where to send requests, the token to
    send them with, and the run's own account to bill them to."""

    grant: ModelGrant
    url: str
    token: str
    scope: 'UsageScope | None' = None


class ModelGrants(GrantStore):
    def open(self, *, sandbox: 'Sandbox', scope: 'UsageScope | None' = None, kind: str = '') -> OpenModelGrant:
        token, token_hash = self.mint()
        grant = ModelGrant.objects.create(
            sandbox=sandbox,
            user=getattr(scope, 'user', None),
            usage_kind=kind,
            task_run_id=getattr(scope, 'task_run_id', None),
            token_hash=token_hash,
            expires_at=self.expiry(),
        )
        return OpenModelGrant(grant=grant, url=InstanceValues.address('MODEL_GATE_URL'), token=token, scope=scope)

    async def afind(self, token: str) -> ModelGrant | None:
        """The live grant this token opens, or None."""
        grant = await (
            ModelGrant.objects.select_related('sandbox')
            .filter(token_hash=self.hash(token))
            .afirst()
        )
        return grant if grant is not None and grant.is_live else None
