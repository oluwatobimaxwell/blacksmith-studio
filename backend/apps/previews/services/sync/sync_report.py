from __future__ import annotations

from dataclasses import dataclass

__all__ = ['SyncReport']


@dataclass
class SyncReport:
    """What one sync changed."""

    slept: int = 0
    woken: int = 0
    visited: int = 0
    lost: int = 0
    removed: int = 0
    abandoned: int = 0
    #: Removed because the workspace's trial expired, or its plan dropped
    #: live preview, long enough ago.
    withdrawn: int = 0
    #: Newly held: the trial expired or the plan dropped live preview.
    held: int = 0
