"""`WebEntry` — the service in a Compose project that receives web traffic, and the address it is served at."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['WebEntry']


@dataclass(frozen=True)
class WebEntry:
    #: The Compose service's name.
    service: str
    #: The port it listens on inside its container; None before a deploy reads it from the Compose file.
    port: int | None
    #: Its part of the address: `shop` in `shop.<server>.<MACHINE_DOMAIN>`.
    label: str
