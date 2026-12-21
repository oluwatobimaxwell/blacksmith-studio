"""`ServerCallCheck` — whether an uploaded bundle's server checks that its calls come from Studio."""

from __future__ import annotations

from typing import ClassVar

from apps.studio_apps.bundles.bundle import Bundle
from apps.studio_apps.manifests.manifest import Manifest
from apps.studio_apps.manifests.server_reader import ServerReader

__all__ = ['ServerCallCheck']


class ServerCallCheck:
    """A server built with an SDK that checks Studio's signature carries the header it reads: the bundler keeps the
    name as written. One built before signing, or by hand without it, does not."""

    MARKER: ClassVar[bytes] = b'x-studio-signature'

    @classmethod
    def checks_calls(cls, bundle: Bundle, manifest: Manifest) -> bool:
        if manifest.server is None:
            return False
        return any(
            cls.MARKER in content for path, content in bundle.files.items() if path.startswith(ServerReader.FOLDER)
        )
