"""`Refusal` — an error whose sentence is written for the person, so a view may show it.

A domain refuses something with a sentence it chose, never with text from a lower layer: wrap another refusal by its
`said`, and log anything else. Views show `said` and nothing else, so an error that is not a Refusal never reaches a
response by accident.
"""

from __future__ import annotations

__all__ = ['Refusal']


class Refusal(Exception):
    def __init__(self, said: str) -> None:
        super().__init__(said)
        self.said = said
