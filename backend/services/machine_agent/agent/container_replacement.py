"""`ContainerReplacement` — the agent's container swapped for one of a newer image, run by the update helper."""

from __future__ import annotations

import logging
import time
from typing import Any

__all__ = ['ContainerReplacement']

logger = logging.getLogger('agent')

#: What the agent is given by the install script; the rest of an image's environment is the image's own.
OWN_ENV = 'BLACKSMITH_'
#: How long the new one has to show it runs before the old one is let go.
SETTLE_SECONDS = 5


class ContainerReplacement:
    """The old container is renamed and stopped, not removed, until the new one runs: when it does not, the new one
    goes and the old one comes back as it was."""

    def __init__(self, docker: Any) -> None:
        self._docker = docker

    def run(self, old_id: str, image: str) -> None:
        old = self._docker.containers.get(old_id)
        name = old.name
        config = old.attrs.get('Config') or {}
        host = old.attrs.get('HostConfig') or {}
        old.rename(f'{name}-previous')
        old.stop(timeout=10)
        new = None
        try:
            new = self._docker.containers.run(
                image,
                name=name,
                detach=True,
                environment=[each for each in config.get('Env') or [] if each.startswith(OWN_ENV)],
                volumes=list(host.get('Binds') or []),
                restart_policy=host.get('RestartPolicy') or {'Name': 'unless-stopped'},
            )
            time.sleep(SETTLE_SECONDS)
            new.reload()
            if new.status != 'running':
                raise RuntimeError(f'the new container is {new.status}')
        except Exception:
            logger.exception('The new agent did not start; putting the previous one back.')
            if new is not None:
                new.remove(force=True)
            old.rename(name)
            old.start()
            return
        old.remove(force=True)
        logger.info('Updated to %s.', image)
