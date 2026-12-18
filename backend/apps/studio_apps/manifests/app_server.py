"""`AppServer`: an outside app's backend, as its manifest declares it, which Studio runs for each installation."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['AppServer']


@dataclass(frozen=True)
class AppServer:
    #: What it runs on, such as `node22`.
    runtime: str
    #: The bundle file it starts from, under `server/`.
    entry: str

    @classmethod
    def of(cls, raw: Any) -> AppServer | None:
        """A `server` `ServerReader` has already checked, or none for an app with only screens."""
        return cls(runtime=raw['runtime'], entry=raw['entry']) if raw else None
