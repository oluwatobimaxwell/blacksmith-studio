"""`EnvironmentVariableListing` — what an environment's Variables tab shows."""

from __future__ import annotations

from dataclasses import dataclass

from apps.previews.models import PreviewVariable

__all__ = ['EnvironmentVariableListing']


@dataclass(frozen=True)
class EnvironmentVariableListing:
    #: Every environment of the project reads these.
    shared: list[PreviewVariable]
    #: Its kind's, on its target; one with a shared one's key wins.
    target: list[PreviewVariable]
    #: This environment's own, which win over both.
    own: list[PreviewVariable]
    #: Changed since its last deploy that went live.
    needs_redeploy: bool
