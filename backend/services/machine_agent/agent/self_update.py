"""`SelfUpdate` — the agent replacing itself with a newer image when we ask, by a helper container that outlives it."""

from __future__ import annotations

import asyncio
import logging
import socket
from typing import Any

__all__ = ['SelfUpdate']

logger = logging.getLogger('agent')

HELPER_NAME = 'blacksmith-machine-updater'
SOCKET = '/var/run/docker.sock'


class SelfUpdate:
    """A container cannot remove itself and start its successor, so a helper from the new image does both. The new
    image is pulled first: when it cannot be, nothing changes and the agent goes on as it is."""

    def __init__(self, docker: Any) -> None:
        self._docker = docker
        self._is_updating = False

    def handle(self, message: dict, *, is_busy: bool) -> None:
        """Never in the middle of a deploy: we ask again once it ends."""
        image = str(message.get('image') or '')
        if not image or self._is_updating:
            return
        if is_busy:
            logger.info('Not updating while a deploy runs; asked again later.')
            return
        self._is_updating = True
        task = asyncio.create_task(asyncio.to_thread(self._start, image))
        task.add_done_callback(self._ended)

    def _start(self, image: str) -> None:
        self._docker.images.pull(image)
        self._remove_old_helper()
        self._docker.containers.run(
            image,
            command=['python', '-m', 'agent.replace', socket.gethostname(), image],
            name=HELPER_NAME,
            detach=True,
            remove=True,
            volumes={SOCKET: {'bind': SOCKET, 'mode': 'rw'}},
        )
        logger.info('Updating to %s.', image)

    def _remove_old_helper(self) -> None:
        """One left from an update that did not finish."""
        for container in self._docker.containers.list(all=True, filters={'name': HELPER_NAME}):
            container.remove(force=True)

    def _ended(self, task: asyncio.Task) -> None:
        self._is_updating = False
        if not task.cancelled() and task.exception():
            logger.error('Could not update: %s', task.exception())
