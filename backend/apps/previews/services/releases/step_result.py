from __future__ import annotations

__all__ = ['StepResult']


class StepResult:
    """What a release step tells the task that ran it to do next."""

    NEXT = 'next'
    AGAIN = 'again'
    DONE = 'done'
