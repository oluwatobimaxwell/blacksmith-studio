from __future__ import annotations

import asyncio

from channels.db import database_sync_to_async

from apps.realtime_v2.utils import ChannelKind
from apps.realtime_v2.policies.deploy import DeployChannelPolicy


class RuntimeChannelPolicy(DeployChannelPolicy):
    """`runtime:<deploy id>`: the same people as the deploy's own channel. While anyone is joined, its server keeps
    following what the deploy's services print."""

    kind = ChannelKind.RUNTIME

    async def while_joined(self, key: str) -> None:
        from apps.deployments.services.runtime_logs import ASK_AGAIN_SECONDS, RuntimeLogs

        while True:
            await database_sync_to_async(RuntimeLogs.keep_following)(key)
            await asyncio.sleep(ASK_AGAIN_SECONDS)
