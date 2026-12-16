from __future__ import annotations

__all__ = ['ReleasePacing']


class ReleasePacing:
    #: Between reads of a running build.
    POLL_SECONDS = 4
    #: Between asks for a free builder.
    BUSY_SECONDS = 30
