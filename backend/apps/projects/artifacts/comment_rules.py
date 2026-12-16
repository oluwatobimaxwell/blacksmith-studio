"""`CommentRules` — what one artifact type says about comments on it: where a thread may point, and what change may be
suggested there. A type that takes comments has its own subclass; the threads and suggestions themselves are the same
for every type."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.projects.models import ArtifactThread

__all__ = ['CommentRules']


class CommentRules:
    def anchor(self, anchor: dict[str, Any], quote: str) -> dict[str, Any]:
        """The anchor kept for a new thread. Raises `ArtifactRefused` for one that points nowhere on this type."""
        raise NotImplementedError

    def change(self, thread: 'ArtifactThread', change: dict[str, Any]) -> dict[str, Any]:
        """The change kept for a suggestion in `thread`. Raises `ArtifactRefused` for one this type cannot apply."""
        raise NotImplementedError
