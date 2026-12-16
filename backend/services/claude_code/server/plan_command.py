"""`PlanCommand` — `/plan` at the start of a message: that turn is planned in Claude Code's plan mode before anything
is changed. The command itself is taken out; what follows it is what to plan."""
from __future__ import annotations

import re

from services.claude_code.server.turn_content import Content

__all__ = ['PlanCommand']

_COMMAND = re.compile(r'^\s*/plan(?=\s|$)\s*')


class PlanCommand:
    #: What is planned when `/plan` comes alone.
    DEFAULT = "Plan the work this chat is about: read what it touches, then present the plan."

    @classmethod
    def split(cls, content: Content) -> tuple[bool, Content]:
        """Whether the message asks for a plan, and the message without the command."""
        if isinstance(content, str):
            found = _COMMAND.match(content)
            return (True, content[found.end():] or cls.DEFAULT) if found else (False, content)
        first = next((index for index, block in enumerate(content) if block.get('type') == 'text'), None)
        if first is None:
            return False, content
        asked, text = cls.split(str(content[first].get('text') or ''))
        if not asked:
            return False, content
        return True, [*content[:first], {**content[first], 'text': text}, *content[first + 1:]]
