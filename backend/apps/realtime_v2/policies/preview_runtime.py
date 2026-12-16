from __future__ import annotations

import asyncio
import threading
from concurrent.futures import ThreadPoolExecutor

from apps.realtime_v2.utils import ChannelKind
from apps.realtime_v2.policies.project import ProjectChannelPolicy


class PreviewRuntimeChannelPolicy(ProjectChannelPolicy):
    """`preview_runtime:<project id>`: the same people as the project's channel. While anyone is joined, one of them
    follows the running preview on its host; the others take over when it leaves."""

    kind = ChannelKind.PREVIEW_RUNTIME
    #: Between tries to take the follow over, or to see whether the preview runs again.
    WAIT_SECONDS = 5
    #: A follow holds its thread for as long as it runs: its own pool, so the one the rest of the sync work shares never
    #: fills up with them.
    FOLLOWERS = ThreadPoolExecutor(max_workers=64, thread_name_prefix='preview-follow')

    async def while_joined(self, key: str) -> None:
        from apps.previews.services import PreviewFollow

        stop = threading.Event()
        follow = PreviewFollow()
        loop = asyncio.get_running_loop()
        try:
            while True:
                await loop.run_in_executor(self.FOLLOWERS, follow.run, key, stop)
                await asyncio.sleep(self.WAIT_SECONDS)
        finally:
            stop.set()
