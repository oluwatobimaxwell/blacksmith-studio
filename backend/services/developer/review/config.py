"""`ReviewConfig` — the knobs a review run actually has.

Almost none, now. The old configuration existed to keep a language
model inside a context window: batch sizes, an output-token ceiling,
a retry count for a JSON body that kept arriving truncated. Claude
Code takes its own diff, reads what it needs, and is held to the
schema by the CLI, so there is nothing left of that to tune.

What survives is the facts a run cannot work out for itself: how loud
a finding has to be before it is worth someone's attention, and which
GitHub identity is ours, needed to tell our own prior comments apart
from the replies underneath them.

Read from settings on every construction rather than at import, so a
test can override either without reaching into module state.
"""

from __future__ import annotations

from dataclasses import dataclass

from django.conf import settings

from services.developer.review.severity import Severity

__all__ = ['ReviewConfig']

DEFAULT_BOT_LOGIN = 'lars-blacksmith-exp[bot]'

#: A thread longer than this is not a conversation any more, and the
#: reply only ever answers the last few turns.
DEFAULT_MAX_THREAD_COMMENTS = 30


@dataclass(frozen=True, slots=True)
class ReviewConfig:
    min_severity: Severity = Severity.LOW
    bot_login: str = DEFAULT_BOT_LOGIN
    max_thread_comments: int = DEFAULT_MAX_THREAD_COMMENTS

    @classmethod
    def from_settings(cls) -> 'ReviewConfig':
        return cls(
            min_severity=cls._min_severity(),
            bot_login=getattr(
                settings, 'PR_REVIEW_BOT_LOGIN', DEFAULT_BOT_LOGIN,
            ),
            max_thread_comments=int(getattr(
                settings, 'PR_REVIEW_MAX_THREAD_COMMENTS',
                DEFAULT_MAX_THREAD_COMMENTS,
            )),
        )

    @staticmethod
    def _min_severity() -> Severity:
        raw = getattr(settings, 'PR_REVIEW_MIN_SEVERITY', None)
        if raw is None:
            return Severity.LOW
        if isinstance(raw, int):
            return Severity(raw)
        return Severity.parse(str(raw))
