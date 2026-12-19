"""`SandboxSession` — a session for Studio's calls to apps' backends, on the sandbox network."""

from __future__ import annotations

import requests

__all__ = ['SandboxSession']


class SandboxSession(requests.Session):
    """Never through a proxy the host may name."""

    def __init__(self) -> None:
        super().__init__()
        self.trust_env = False
