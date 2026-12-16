from __future__ import annotations

__all__ = ['BuildState']


class BuildState:
    RUNNING = 'running'
    DONE = 'done'
    FAILED = 'failed'
