"""`Toolchains` — the server's shared toolchains, and their one writer.

A short-lived container from the sandbox image runs `mise install` into the
shared volume and nothing else: as `app`, through the egress proxy, with
mise's plugin backends turned off so no repository's script runs here. Only
tools in `config.SHARED_TOOLS` are installed, at versions that are plainly
versions; anything else a sandbox installs into its own volume.
"""
from __future__ import annotations

import logging
import re
import threading
from typing import TYPE_CHECKING

from services.launcher.server.config import config
from services.launcher.server.errors import LauncherError

if TYPE_CHECKING:
    from services.launcher.server.containers import Containers

logger = logging.getLogger(__name__)

__all__ = ['Toolchains']

_SPEC = re.compile(r'^(?P<name>[a-z]+)@[0-9A-Za-z][0-9A-Za-z._+-]{0,63}$')


class Toolchains:
    #: One install at a time: a second asking for the same JDK finds it
    #: installed once the first is done.
    _installing = threading.Lock()
    #: Whether the volume is `app`'s yet: set once per process.
    _owned = False

    def __init__(self, containers: 'Containers') -> None:
        self._containers = containers

    def shared(self, specs: list[str]) -> list[str]:
        """Of `specs` (`name@version`), those the shared volume takes."""
        return [spec for spec in specs if (found := _SPEC.match(spec)) and found['name'] in config.SHARED_TOOLS]

    def install(self, specs: list[str]) -> list[str]:
        """Install the ones the shared volume takes, answering which."""
        wanted = self.shared(specs)
        if not wanted:
            return []
        image = config.image_for('agent')
        self._containers.ensure_image(image)
        with self._installing:
            if not Toolchains._owned:
                self._own(image)
                Toolchains._owned = True
            self._run(image, wanted)
        return wanted

    def _own(self, image: str) -> None:
        """The volume `app`'s, as Docker makes it root's: a fixed command,
        the one thing here that runs as root."""
        self._containers.client.containers.run(
            image, ['chown', 'app:app', config.TOOLCHAINS_DIR], entrypoint=[], user='0', remove=True,
            network_disabled=True, volumes=self._mount(),
        )

    def _run(self, image: str, wanted: list[str]) -> None:
        container = self._containers.client.containers.run(
            image, ['mise', 'install', '--shared', f'{config.TOOLCHAINS_DIR}/installs', *wanted],
            entrypoint=[], user='app', detach=True, volumes=self._mount(),
            environment={
                **config.env_for(), 'HOME': '/tmp', 'MISE_DATA_DIR': '/tmp/mise', 'MISE_CACHE_DIR': '/tmp/cache',
                'MISE_YES': '1', 'MISE_DISABLE_BACKENDS': 'asdf,vfox',
            },
            labels={config.IO_LABEL: 'toolchains'}, **self._containers.limits(),
        )
        try:
            code = container.wait(timeout=config.INSTALL_TIMEOUT_SECONDS).get('StatusCode', 1)
            if code != 0:
                tail = container.logs(tail=5).decode('utf-8', 'replace').strip()
                raise LauncherError(f'could not install {", ".join(wanted)}: {tail[-300:]}')
            logger.info('launcher: installed %s into the shared toolchains', ', '.join(wanted))
        except LauncherError:
            raise
        except Exception as exc:
            raise LauncherError(self._containers.reason(exc)) from exc
        finally:
            container.remove(force=True)

    @staticmethod
    def _mount() -> dict:
        return {config.TOOLCHAINS_VOLUME: {'bind': config.TOOLCHAINS_DIR, 'mode': 'rw'}}
