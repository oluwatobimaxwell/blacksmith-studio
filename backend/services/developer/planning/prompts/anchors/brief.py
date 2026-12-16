"""The brief already exists — plan against it."""

from __future__ import annotations

from services.developer.planning.prompts.anchors.anchor import Anchor

__all__ = ['BriefAnchor']


class BriefAnchor(Anchor):
    """A brief somebody agreed to, optionally against a picked feature.

    The feature block is passed in rather than built here: the app
    already renders one, and it exists precisely so a feature cannot
    mean one thing on Sprint 01 and another on Sprint 04.
    """

    def __init__(self, brief: str, *, feature: str = '') -> None:
        self._brief = brief.strip()
        self._feature = feature.strip()

    @property
    def writes_brief(self) -> bool:
        return False

    def render(self) -> str:
        lines = [
            'WHAT THIS SPRINT IS FOR',
            '',
            'The brief below is agreed and is not yours to rewrite. '
            'Every ticket must ladder up to a part of it and none may '
            'contradict it. Where it is silent, the repository decides '
            'scope — not what you would rather build.',
            '',
            self._brief,
        ]
        if self._feature:
            lines.extend(['', self._feature])
        return '\n'.join(lines)
