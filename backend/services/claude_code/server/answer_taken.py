"""`AnswerTaken` — what became of an answer sent to `/run/answer`."""
from __future__ import annotations

from enum import StrEnum

__all__ = ['AnswerTaken']


class AnswerTaken(StrEnum):
    TAKEN = 'taken'
    #: No call waits on it: answered already, or the reply stopped.
    NOT_OPEN = 'not_open'
    BAD = 'bad_answer'
