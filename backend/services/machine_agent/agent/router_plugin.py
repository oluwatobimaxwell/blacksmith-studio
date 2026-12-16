"""`RouterPlugin` — our Traefik middleware, `review`, shipped with the runner and put in the router before it starts."""

from __future__ import annotations

import hashlib
import io
import tarfile
from pathlib import Path

__all__ = ['RouterPlugin']

#: Where the runner's image keeps the plugin's source, beside the agent.
SOURCE = Path(__file__).resolve().parent.parent / 'router_plugin'
MODULE = 'github.com/blacksmith/review'
#: The name a route's labels give the plugin.
NAME = 'review'


class RouterPlugin:
    """Traefik runs a local plugin from its source, under `/plugins-local/src/<module>`, read when it starts. Its
    version is a digest of that source, so a router started with another one is started again."""

    def __init__(self, source: Path = SOURCE) -> None:
        self._source = source

    def files(self) -> list[Path]:
        """The plugin as Traefik reads it: its manifest, module and code, without its tests."""
        return sorted(
            path for path in self._source.iterdir()
            if path.name in ('.traefik.yml', 'go.mod') or (path.suffix == '.go' and not path.name.endswith('_test.go'))
        )

    def version(self) -> str:
        digest = hashlib.sha256()
        for path in self.files():
            digest.update(path.name.encode())
            digest.update(path.read_bytes())
        return digest.hexdigest()[:12]

    def archive(self) -> bytes:
        """A tar to unpack at the router's root."""
        buffer = io.BytesIO()
        with tarfile.open(fileobj=buffer, mode='w') as tar:
            for path in self.files():
                tar.add(path, arcname=f'plugins-local/src/{MODULE}/{path.name}')
        return buffer.getvalue()

    @staticmethod
    def flags() -> list[str]:
        return [f'--experimental.localPlugins.{NAME}.moduleName={MODULE}']
