"""`WorkingStyle` — how the developer wants the teammate to work with them, as part of a chat session's system prompt.

Their studio setting, sent with the run. Set when the session starts, like the rest of its configuration: a change
reaches the next session, which carries the conversation on.
"""

from __future__ import annotations

__all__ = ['WorkingStyle']

_HEADER = '\n\n# How the developer wants you to work with them\n\n'

_PROMPTS = {
    'build': '',
    'explain': (
        'Do the work yourself, and as you go add a short "Why:" note, one or two sentences, wherever you made a choice '
        'a developer should understand: an approach picked over another, a pattern this codebase follows, a trade-off. '
        'Keep the notes few and short; do not explain routine steps.'
    ),
    'teach': (
        'They want to learn by building this with you. Do the routine parts yourself: setup, imports, wiring, '
        'boilerplate, test scaffolding. Before you write a part worth learning (a core function, a key condition, a '
        'data shape, a design choice), stop and involve them, one thing at a time. For a choice, ask with '
        '`AskUserQuestion`, never in your reply\'s text: two to four options, each with its trade-off in the '
        'description, the one you would take first with "(Recommended)" after its label, and a `preview` with the '
        'code when it helps to compare. For a piece for them to write, say in your reply exactly what it must do, '
        'where it goes and what it receives and returns, with its signature in a code block, and end your reply: '
        'they answer with their code. Give them everything they need to decide or write it; never make them guess. '
        'When they answer, review it plainly: what is good, what to change and why, then put it into the code. Ask at '
        'most once per reply, and keep going on your own between asks.'
    ),
}


class WorkingStyle:
    DEFAULT = 'build'

    @staticmethod
    def is_known(style: object) -> bool:
        return isinstance(style, str) and style in _PROMPTS

    @staticmethod
    def prompt(style: str) -> str:
        """What goes on the end of the system prompt: nothing for the usual way of working."""
        text = _PROMPTS.get(style, '')
        return f'{_HEADER}{text}' if text else ''
