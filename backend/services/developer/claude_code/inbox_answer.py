from __future__ import annotations

from typing import Any, NamedTuple

__all__ = ['InboxAnswer']


class InboxAnswer(NamedTuple):
    """The developer's answer to a question the session's agent is waiting on: `question` is the id of its
    `AskUserQuestion` call; `body` is `{answers, annotations}`, or `{skip: true}`."""

    question: str
    body: dict[str, Any]

    def payload(self, session: str) -> dict[str, Any]:
        """As the sidecar's `/run/answer` takes it."""
        return {'session': session, 'question': self.question, **self.body}
