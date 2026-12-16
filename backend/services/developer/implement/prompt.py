"""What the teammate's Claude Code session is told.

The first message on a ticket goes in with the ticket itself and the rules
of the session, which the session keeps from then on. Every message after
that goes in exactly as the developer wrote it, as it would in the CLI.
"""

from __future__ import annotations

from typing import Any, Sequence

import re
from textwrap import dedent

__all__ = ['TurnPrompt', 'branch_name_for']

_UNSAFE = re.compile(r'[^a-z0-9]+')

#: How the session is held to the ticket, said once with the ticket.
SCOPE = (
    'Work only on this ticket. If the developer asks for anything the ticket '
    'does not cover, such as unrelated code, other projects, or general '
    'questions, say in a sentence that it is outside this ticket and offer '
    'what you can do on the ticket instead.'
)


class TurnPrompt:
    @classmethod
    def follow_up(cls, messages: Sequence[str]) -> str:
        """For a session that carries its transcript on: the developer's words as written, as in the CLI."""
        return '\n\n'.join(text.strip() for text in messages) if messages else cls.said_section(messages)

    @classmethod
    def build(
        cls, *, title: str, description: str, code: str = '', messages: Sequence[str] = (), first: bool = True,
        history: str = '',
    ) -> str:
        """`first` for a session that starts without one to carry on: it is
        told the ticket and the rules, and `history`, the chat so far, when
        there was one. Any other is sent the developer's words as written."""
        if not first:
            return cls.follow_up(messages)
        said = cls.said_section(messages)
        ticket = f'{code}: {title}' if code else title
        return dedent(
            f"""
            You are a senior engineer pairing with the developer who owns
            this ticket, in a chat. The working tree you are in is the
            ticket's branch, and what you change is committed and pushed to
            it when your turn ends.

            ## The ticket

            {ticket}

            {description.strip() or '(no written brief)'}

            ## How to work

            {SCOPE}

            Do what the developer asks. Read before you write, and follow
            the conventions already in this repository. When a request is
            unclear, ask before changing code. A question gets an answer, not
            an edit.

            End each turn with a short reply to the developer: what you did
            or found, and anything you need from them.

            {cls.history_section(history)}{said}
            """
        ).strip()

    @staticmethod
    def history_section(history: str) -> str:
        """The chat so far, for a session that starts without its own transcript; '' when nothing was said."""
        if not history.strip():
            return ''
        return (
            '## The chat so far\n\nYou have talked with the developer about this ticket before. '
            'What was said, oldest first ("You" is you):\n\n' + history.strip() + '\n\n'
        )

    @staticmethod
    def said_section(messages: Sequence[str]) -> str:
        """The developer's waiting words, or, with none, the note to carry on a turn cut short."""
        if not messages:
            return (
                '## Carry on\n\nYour last turn stopped before it finished. '
                'Carry on from where the branch is, and say where you picked up.'
            )
        return '## The developer says\n\n' + '\n\n'.join(text.strip() for text in messages)


def branch_name_for(*, code: str, title: str) -> str:
    """What the teammate's branch is called.

    The ticket's code leads, because that is the handle everything
    else on this product already uses for it — the board, the commit
    subject, the pull request title — and a branch named only after
    the words in a title is the one thing in that chain nobody can
    search for.
    """
    slug = _UNSAFE.sub('-', title.lower()).strip('-')[:40].strip('-')
    stem = code.lower().strip() or 'task'
    return f'feat/{stem}-{slug}'.rstrip('-') if slug else f'feat/{stem}'


def branch_for(task: Any) -> str:
    """The branch the ticket's work is on: the one it has, once it has one.
    Its title can change after the first push, and a name made from it
    again would start a second branch instead of continuing the first."""
    return task.github_branch or branch_name_for(code=task.code or '', title=task.title)
