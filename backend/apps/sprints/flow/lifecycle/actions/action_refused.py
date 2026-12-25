"""`ActionRefused` — an action that could not do its work, for a reason the person can act on: its run fails with
`message`, which they read on the ticket."""

from __future__ import annotations


class ActionRefused(Exception):
    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message
