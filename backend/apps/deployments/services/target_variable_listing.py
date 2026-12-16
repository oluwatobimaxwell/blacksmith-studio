"""`TargetVariableListing` — what an environment's Variables page in Infrastructures shows."""

from __future__ import annotations

from dataclasses import dataclass

from apps.previews.models import PreviewVariable

__all__ = ['TargetVariableListing']


@dataclass(frozen=True)
class TargetVariableListing:
    #: Every environment of the project reads these.
    shared: list[PreviewVariable]
    #: Everything it deploys reads these; one with a shared one's key wins.
    own: list[PreviewVariable]
