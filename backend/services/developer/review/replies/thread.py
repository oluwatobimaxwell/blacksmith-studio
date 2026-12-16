"""The pull request conversation, as the agent will read it.

Value objects. `Thread.of` turns GitHub's comment dicts into something
renderable and drops the ones with nothing in them; `render` lays it
out as a transcript.

A transcript rather than alternating chat turns because the agent
takes a single prompt, not a message list. It costs the implicit "this
one was you" that roles carried, so every line is labelled instead and
the instructions name which label is ours.
"""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ThreadComment', 'Thread']


@dataclass(frozen=True, slots=True)
class ThreadComment:
    author: str
    body: str

    @property
    def is_empty(self) -> bool:
        return not self.body.strip()


@dataclass(frozen=True, slots=True)
class Thread:
    comments: tuple[ThreadComment, ...] = ()

    def __bool__(self) -> bool:
        return bool(self.comments)

    @classmethod
    def of(cls, comments: list[dict], *, limit: int) -> 'Thread':
        """Oldest first, capped at the most recent `limit`.

        The cap is a tail rather than a head: a long argument's most
        recent turns are the ones being replied to, and the opening of
        a forty-comment thread is context nobody needs to answer the
        last line of it."""
        parsed = [
            comment for comment in (
                ThreadComment(
                    author=(c.get('user_login') or '').strip() or 'author',
                    body=c.get('body') or '',
                )
                for c in comments
            )
            if not comment.is_empty
        ]
        return cls(comments=tuple(parsed[-limit:] if limit > 0 else parsed))

    @property
    def last(self) -> ThreadComment | None:
        return self.comments[-1] if self.comments else None

    def render(self) -> str:
        return '\n\n'.join(
            f'[{comment.author}]\n{comment.body.strip()}'
            for comment in self.comments
        )
