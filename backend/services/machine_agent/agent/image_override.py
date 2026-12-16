"""`ImageOverride` — the file laid over a project's Compose file to name each service it builds after its image in the
registry, so the build is tagged for it and pushed there."""

from __future__ import annotations

import json
from pathlib import Path

__all__ = ['ImageOverride']


class ImageOverride:
    def __init__(self, path: Path) -> None:
        self.path = path

    def write(self, registry: str, name: str, services: list[str], commit: str) -> None:
        self.path.write_text(json.dumps({
            'services': {service: {'image': self.image(registry, name, service, commit)} for service in services},
        }, indent=2))

    @staticmethod
    def image(registry: str, name: str, service: str, commit: str) -> str:
        """`<registry>/<project>/<service>:<commit>`; an image's name is lowercase."""
        return f'{registry}/{name}/{service.lower()}:{commit[:12] or "latest"}'
