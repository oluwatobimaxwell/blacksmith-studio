from __future__ import annotations

from asgiref.sync import sync_to_async

from apps.realtime_v2.utils import ChannelKind
from apps.realtime_v2.policies.base import ChannelPolicy


class WorkspaceChannelPolicy(ChannelPolicy):
    """`workspace:<id>`: who may manage the workspace's machines, as its machines and infrastructures are listed to."""

    kind = ChannelKind.WORKSPACE

    async def allows(self, user, key: str) -> bool:
        from apps.organizations.models import Organization
        from utils.capabilities.orchestrator import Capabilities

        if not self.is_uuid(key):
            return False
        organization = await Organization.objects.filter(pk=key).afirst()
        if organization is None:
            return False
        return await sync_to_async(Capabilities.for_user(user).allows)('can_manage_machines', organization=organization)
