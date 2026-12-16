"""`ComposeService` — one service in a Compose file, as the setup offers it."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ComposeService']


@dataclass(frozen=True)
class ComposeService:
    name: str
    #: The port it listens on inside its container, where the file says: its first `expose`, else the container side of
    #: its first `ports`. None where it says neither.
    port: int | None
    #: Where it would be served on staging, as the main service and as one of the others; empty before the setup has
    #: a server to serve it from.
    main_address: str = ''
    address: str = ''
    #: The named volumes it keeps its data in.
    volumes: tuple[str, ...] = ()
    #: Whether it mounts a folder of the code or the server.
    binds: bool = False
    #: The ports it opens on the server, as the file says: `{'published': 8001, 'target': 8001}` each.
    ports: tuple[dict, ...] = ()
