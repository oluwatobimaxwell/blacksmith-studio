"""`BundleOutline` — an uploaded bundle as review reads it: its manifest and its files' names, nothing unpacked."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['BundleOutline']


@dataclass(frozen=True)
class BundleOutline:
    manifest: Any
    paths: frozenset[str]
