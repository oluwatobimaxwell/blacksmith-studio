from __future__ import annotations

import logging

from django.conf import settings
from django.core.cache import cache

logger = logging.getLogger(__name__)


class SandboxCapacity:
    """How many sandboxes one workspace may have: no more than the workspace allowance, nor than the server runs (the
    launcher's answer, kept for a minute). None with sandboxes off."""

    CACHE_KEY = 'flow:sandbox-limit'
    SECONDS = 60
    #: Kept for an answer of none, so an unreachable launcher is not asked on every move.
    UNKNOWN = -1

    def limit(self) -> int | None:
        if not settings.AGENT_SANDBOXES_ENABLED:
            return None
        known = cache.get(self.CACHE_KEY)
        if known is None:
            known = self._ask()
            cache.set(self.CACHE_KEY, known, self.SECONDS)
        allowance = self.allowance()
        return allowance if known == self.UNKNOWN else min(known, allowance)

    @staticmethod
    def allowance() -> int:
        """The most one workspace may have, whatever the server runs."""
        return settings.WORKSPACE_MAX_SANDBOXES

    def _ask(self) -> int:
        # Lazy: the developer services load the GitHub ones, which load the sprint services this is part of.
        from services.developer.container.errors import ContainerError
        from services.developer.container.launcher_engine import LauncherEngine

        try:
            _, limit = LauncherEngine().capacity()
        except ContainerError:
            logger.warning('flow: the launcher did not say its sandbox capacity', exc_info=True)
            return self.UNKNOWN
        return limit if limit > 0 else self.UNKNOWN
