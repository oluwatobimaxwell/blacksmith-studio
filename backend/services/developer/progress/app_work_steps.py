"""`AppWorkSteps` — the steps the agent takes on a Studio app: reading, editing or running something in its folder.
Drawn on the app's card with the rest of the work on it, rather than among the steps on the repository."""

from __future__ import annotations

import posixpath
import re
from typing import Any

from services.developer.container.spec import APPS_DIR

__all__ = ['AppWorkSteps']

#: An app's folder, named by the app's id, wherever a call names it: its path, or a command's words.
IN_APP = re.compile(rf'{re.escape(APPS_DIR)}/([a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*)')

#: Where a command moves the shell to: each `cd` it runs, the path it names.
MOVES = re.compile(r'(?:^|[;&|(]\s*|command=)cd\s+([^\s;&|)]+)')

#: The apps kit and its command line, which only work on an app uses.
APPS_KIT = re.compile(r'\bblacksmith-apps\b')

#: The tool that runs commands, in the shell that stays where its last `cd` left it.
COMMAND_TOOL = 'Bash'


class AppWorkSteps:
    """Which app each step of a run is on. A path names one; a command with none runs where the shell is, which a run
    follows from its `cd`s, as the shell keeps its place from one command to the next; a command of the apps kit
    with neither is on the app worked on last. Where the shell is can't always be told (`cd -`, `cd $DIR`, a `cd`
    relative to somewhere unknown): then a command is ordinary work."""

    def __init__(self) -> None:
        #: The shell's directory as its `cd`s give it; '' where that can't be told.
        self._shell_dir = ''
        self._last = ''

    def of(self, event: dict[str, Any], line: str) -> dict[str, str] | None:
        """The step as the app's card keeps it, or None for one not on an app or not worth a line."""
        if event.get('kind') != 'tool' or not line:
            return None
        said = f'{event.get("path") or ""} {event.get("summary") or ""}'
        named = IN_APP.search(said)
        key = named.group(1) if named else ''
        if event.get('name') == COMMAND_TOOL:
            key = self._command_on(said, key)
        if key:
            self._last = key
        return {'tool': 'work', 'id': key, 'line': line} if key else None

    def _command_on(self, said: str, named: str) -> str:
        for path in MOVES.findall(said):
            self._shell_dir = self._moved(path)
        here = IN_APP.match(f'{self._shell_dir}/') if self._shell_dir else None
        return named or (here.group(1) if here else '') or (self._last if APPS_KIT.search(said) else '')

    def _moved(self, path: str) -> str:
        path = path.strip('\'"')
        if not path or '$' in path or path.startswith(('~', '-')):
            return ''
        if path.startswith('/'):
            return posixpath.normpath(path)
        return posixpath.normpath(posixpath.join(self._shell_dir, path)) if self._shell_dir else ''
