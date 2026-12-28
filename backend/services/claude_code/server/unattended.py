"""`Unattended` — a chat no person is reading as it works: one Flow started. Its agent asks nobody and decides itself.

Set when the session starts, like the rest of its configuration. In place of the developer's working style, which is
how they want to be worked with: here nobody is.
"""

from __future__ import annotations

from services.claude_code.server.working_style import WorkingStyle

__all__ = ['Unattended']


class Unattended:
    PROMPT = (
        '\n\n# Nobody is reading this chat\n\n'
        'Flow started this chat to move a ticket on, and no person reads it as you work. Never ask a question or wait '
        'for an answer: `AskUserQuestion` is refused here. Where you would ask, decide yourself: take the option you '
        'would recommend, go on, and say in your reply what you chose and why. Do all of what you were asked before '
        'you stop. Stop early only when something outside your work blocks it (access, credit, a broken environment), '
        'and say what: Flow tells the ticket\'s owner.'
    )

    @classmethod
    def prompt(cls, unattended: bool, working_style: str) -> str:
        """What goes on the end of the system prompt: this, or else the developer's working style."""
        return cls.PROMPT if unattended else WorkingStyle.prompt(working_style)
