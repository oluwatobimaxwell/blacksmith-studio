"""`ReviewBroadcast` — tells the project's tabs that its reviews changed.

Sent after every change to the presence set: queued, reading, asked to
stop, finished. What goes out is the whole set as it now is, so a tab
that shows the newest one it has shows the truth, whichever messages
it missed.

Best-effort: a broadcast that fails must not change what the review
did. The presence set and the log are the record.
"""

from __future__ import annotations

from typing import Any

__all__ = ['ReviewBroadcast']


class ReviewBroadcast:
    def __init__(self, *, project_id: Any) -> None:
        self._project_id = str(project_id)

    def changed(self) -> None:
        # Imported here: this package is imported from both sides of a
        # cycle and must not pull an app in on the way.
        from apps.github.services.active_reviews import ActiveReviews

        ActiveReviews().publish(self._project_id)
