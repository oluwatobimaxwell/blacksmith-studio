"""`PreviewFollow` — a running preview followed on its host while somebody watches it: what its app services print, and
each change to its containers, pushed to its `preview_runtime` channel."""

from __future__ import annotations

import logging
import threading
from contextlib import closing
from dataclasses import asdict
from typing import Any

from django.core.cache import cache
from django.db import connection

from apps.realtime_v2 import RealtimeBus

from apps.previews.services.errors import PreviewHostError
from apps.previews.services.host import PreviewHostClient
from apps.previews.services.environments.preview_environments import PreviewEnvironments
from apps.previews.services.environments.runtime_log_line import RuntimeLogLine

__all__ = ['PreviewFollow']

logger = logging.getLogger(__name__)


class PreviewFollow:
    """One follower a preview, however many watch: the first to take its lock follows, the others wait for it to go."""

    #: How long the host follows for each ask; asked again right after while somebody still watches.
    FOLLOW_SECONDS = 60
    #: Kept while the host speaks, which it does every 15 seconds at least; past it, the follower surely went.
    LOCK_SECONDS = 45
    #: Before asking a host that failed again.
    RETRY_SECONDS = 10

    def __init__(self, host: PreviewHostClient | None = None) -> None:
        self._host = host or PreviewHostClient()

    def run(self, project_id: Any, stop: threading.Event) -> None:
        """Follows until `stop` is set or the preview stops running; nothing when another follower has it."""
        lock = self._lock_key(project_id)
        if not cache.add(lock, True, self.LOCK_SECONDS):
            return
        try:
            while not stop.is_set() and (ref := PreviewEnvironments.running_ref(project_id)):
                self._let_go_of_the_database()
                self._follow_once(project_id, ref, lock, stop)
        finally:
            self._let_go_of_the_database()
            cache.delete(lock)

    def _follow_once(self, project_id: Any, ref: str, lock: str, stop: threading.Event) -> None:
        try:
            with closing(self._host.follow(ref, seconds=self.FOLLOW_SECONDS)) as items:
                for item in items:
                    cache.touch(lock, self.LOCK_SECONDS)
                    if stop.is_set():
                        return
                    self._publish(project_id, item)
        except PreviewHostError:
            logger.warning('previews: could not follow %s on its host', ref, exc_info=True)
            stop.wait(self.RETRY_SECONDS)

    @staticmethod
    def _publish(project_id: Any, item: dict) -> None:
        if item.get('lines'):
            parsed = [RuntimeLogLine.parse(line) for line in item['lines']]
            RealtimeBus.preview_log.publish(project_id, 'appended', service=item['service'], lines=[asdict(one) for one in parsed])
        if item.get('changed'):
            RealtimeBus.preview_services.publish(project_id, 'changed')

    @staticmethod
    def _let_go_of_the_database() -> None:
        """A follow is long and needs no database: no connection is held open through it. Inside a transaction, as in a
        test, the connection is the transaction's and stays."""
        if not connection.in_atomic_block:
            connection.close()

    @staticmethod
    def _lock_key(project_id: Any) -> str:
        return f'previews:follow:{project_id}'
