"""`SkillCommands` — the studio's skills, and the slash commands that run them.

The skills ship in the image as a local plugin, `blacksmith`, which names
each one `blacksmith:<name>`. The developer types `/<name>`; a bare name
would run Claude Code's own skill of that name where there is one (it has
a `code-review`), so each of ours is sent under its full name.

A few of Claude Code's own skills are turned on beside ours. Its
`code-review` is offered as `/bug-review`, since `/code-review` is ours.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

__all__ = ['SkillCommands']

PLUGIN_DIR = Path(__file__).resolve().parent.parent / 'plugin'

_COMMAND = re.compile(r'^/([a-z0-9][a-z0-9-]*)(?=\s|$)')


class SkillCommands:
    PLUGIN = 'blacksmith'
    # Claude Code's own skills the studio offers, by their names in Claude Code.
    BUILT_IN = ('simplify', 'security-review', 'code-review')
    # What the studio calls a built-in whose own name one of ours already has.
    RENAMED = {'bug-review': 'code-review'}

    def __init__(self, root: Path = PLUGIN_DIR) -> None:
        self._root = root

    def names(self) -> list[str]:
        skills = self._root / 'skills'
        return sorted(each.name for each in skills.iterdir() if (each / 'SKILL.md').is_file()) if skills.is_dir() else []

    def expand(self, text: str) -> str:
        """`/<name> …` sent as the plugin's own `/<plugin>:<name> …` when it is
        one of ours, as Claude Code's own name when the studio renamed it, and
        anything else as it was written."""
        found = _COMMAND.match(text)
        if not found:
            return text
        name, rest = found.group(1), text[found.end():]
        if name in self.names():
            return f'/{self.PLUGIN}:{name}{rest}'
        if name in self.RENAMED:
            return f'/{self.RENAMED[name]}{rest}'
        return text

    def runs_one(self, prompt: str) -> bool:
        """Whether `prompt`, as `expand` sent it, runs one of the plugin's skills."""
        return prompt.startswith(f'/{self.PLUGIN}:')

    def options(self) -> dict[str, Any]:
        """What loads the plugin and turns on only its skills and the built-ins the studio offers."""
        names = self.names()
        if not names:
            return {}
        return {
            'plugins': [{'type': 'local', 'path': str(self._root)}],
            'skills': [*(f'{self.PLUGIN}:{name}' for name in names), *self.BUILT_IN],
        }
