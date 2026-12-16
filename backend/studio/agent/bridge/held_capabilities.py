"""`HeldCapabilities` — whether a person holds a capability on a project, as the app's own pages read it."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

__all__ = ['HeldCapabilities']


class HeldCapabilities:
    @staticmethod
    def of(user: Any, project: Any) -> Callable[[str], bool]:
        """Nothing is held by no one."""
        from utils.capabilities import Capabilities

        if user is None:
            return lambda capability: False
        capabilities = Capabilities.for_user(user)
        return lambda capability: capabilities.allows(capability, project=project)
