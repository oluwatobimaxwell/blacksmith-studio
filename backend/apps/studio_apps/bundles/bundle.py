"""`Bundle` — an uploaded app version, unpacked."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['Bundle']


@dataclass(frozen=True)
class Bundle:
    manifest: Any
    #: Every file, by its path in the bundle.
    files: dict[str, bytes]
