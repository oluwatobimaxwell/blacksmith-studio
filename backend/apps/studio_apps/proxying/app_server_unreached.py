"""`AppServerUnreached` — an app's backend could not be reached, or gave no answer in time."""

from __future__ import annotations

__all__ = ['AppServerUnreached']


class AppServerUnreached(Exception):
    pass
