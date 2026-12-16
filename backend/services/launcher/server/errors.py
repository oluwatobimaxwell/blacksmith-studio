"""`LauncherError` — the daemon refused, or could not be reached."""
from __future__ import annotations

__all__ = ['LauncherError']


class LauncherError(Exception):
    """The daemon refused, or could not be reached; or an archive would not
    open."""
