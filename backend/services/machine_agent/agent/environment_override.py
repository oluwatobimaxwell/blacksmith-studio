"""`EnvironmentOverride` — the file laid over a project's Compose file to hand each of its services the environment's
variables."""

from __future__ import annotations

import json
from pathlib import Path

from services.machine_agent.agent.private_text import PrivateText

__all__ = ['EnvironmentOverride']


class EnvironmentOverride:
    """Compose reads `.env` only to fill in `${…}` in the Compose file, so a variable reaches a container only where the
    file names it. This gives every service every variable as its own environment, as a hosting platform does; where a
    service already sets one, ours wins. Readable by root alone, and taken away once the containers are up: they keep
    their values."""

    def __init__(self, path: Path) -> None:
        self.path = path

    def write(self, services: list[str], variables: dict[str, str]) -> None:
        # `$$` is how Compose writes a `$` it must not read as another variable.
        environment = {key: value.replace('$', '$$') for key, value in variables.items()}
        PrivateText.write(self.path, json.dumps({'services': {service: {'environment': environment} for service in services}}, indent=2))

    def remove(self) -> None:
        self.path.unlink(missing_ok=True)
