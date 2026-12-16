"""`RuntimeLogs` — the logs of a deployed project as it runs, followed only while somebody is watching them."""

from __future__ import annotations

import asyncio
import logging

from services.machine_agent.agent.deploy_rules import PROJECT_NAME
from services.machine_agent.agent.log_follow import LogFollow
from services.machine_agent.agent.outbox import Outbox

__all__ = ['RuntimeLogs']

logger = logging.getLogger('agent')

#: However long we are asked to follow for, at most: whoever watches asks again before it runs out.
MOST_SECONDS = 120
MOST_TAIL = 1000


class RuntimeLogs:
    """`logs_follow` starts following a project's logs, or keeps the one already following going a while longer; each
    stops by itself once nobody has asked again in time, so nothing runs for a page nobody has open."""

    def __init__(self, outbox: Outbox) -> None:
        self._outbox = outbox
        #: By deploy id.
        self._following: dict[str, LogFollow] = {}

    def handle(self, message: dict) -> None:
        deploy_id = str(message.get('id') or '')
        name = str(message.get('name') or '')
        if not deploy_id or not PROJECT_NAME.match(name):
            return
        seconds = min(float(message.get('seconds') or 0), MOST_SECONDS)
        following = self._following.get(deploy_id)
        if following:
            following.extend(seconds)
            return
        follow = LogFollow(self._outbox, deploy_id, name, list(message.get('masked') or []))
        follow.extend(seconds)
        self._following[deploy_id] = follow
        task = asyncio.create_task(follow.run(min(int(message.get('tail') or 0), MOST_TAIL)))
        task.add_done_callback(lambda done: self._ended(deploy_id, done))

    def _ended(self, deploy_id: str, task: asyncio.Task) -> None:
        self._following.pop(deploy_id, None)
        if not task.cancelled() and task.exception():
            logger.error('Could not follow the logs of %s.', deploy_id, exc_info=task.exception())
