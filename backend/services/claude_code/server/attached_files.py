"""`AttachedFiles` — files the developer sent with a message, put where the agent can open them.

Each comes as a name and a short-lived link to the bucket. It is saved in
the working tree under `.attachments/`, which git is told to ignore, so it
is readable like any other file and never committed with the work. The
message then names where each one is; one that could not be fetched is
said so, and the message still goes in.

A picture comes with a lasting link too, and the model is shown it by that
link in the message itself: read from the tree, it would come back as its
bytes, on every turn after.
"""

from __future__ import annotations

import logging
import re
import subprocess
import urllib.request
import uuid
from pathlib import Path
from typing import Any

from services.claude_code.server.turn_content import Content, TurnContent

__all__ = ['AttachedFiles']

logger = logging.getLogger(__name__)


class AttachedFiles:
    DIR = '.attachments'
    MAX_FILES = 10
    MAX_BYTES = 25 * 1024 * 1024
    TIMEOUT_SECONDS = 60

    def __init__(self, cwd: Path) -> None:
        self._cwd = cwd

    @classmethod
    def parse(cls, raw: Any) -> list[dict[str, str]] | None:
        """The files a request carries, or None when they are malformed."""
        if raw is None:
            return []
        if not isinstance(raw, list) or len(raw) > cls.MAX_FILES:
            return None
        files = []
        for item in raw:
            name = item.get('name') if isinstance(item, dict) else None
            url = item.get('url') if isinstance(item, dict) else None
            if not isinstance(name, str) or not name.strip():
                return None
            if not cls._is_link(url):
                return None
            link = item.get('link') or ''
            if link and not cls._is_link(link):
                return None
            files.append({'name': name, 'url': url, 'link': link})
        return files

    @staticmethod
    def _is_link(value: Any) -> bool:
        return isinstance(value, str) and value.startswith(('http://', 'https://'))

    def with_files(self, text: str, files: list[dict[str, str]]) -> Content:
        """The message, followed by where each of its files now is, and its pictures to look at."""
        if not files:
            return text
        self._ignored()
        lines = [self._line(item) for item in files]
        note = 'Files sent with this message, saved in the working tree (open them with Read):\n' + '\n'.join(lines)
        said = f'{text}\n\n{note}' if text.strip() else note
        return TurnContent.of(said, [item['link'] for item in files if item.get('link')])

    def _line(self, item: dict[str, str]) -> str:
        name = item['name']
        shown = ' (the picture is in this message: open the file only to use it in the code)' if item.get('link') else ''
        try:
            return f'- {name}: `{self._fetch(item["url"], name)}`{shown}'
        except Exception:
            logger.warning('attached files: could not fetch %s', name, exc_info=True)
            if item.get('link'):
                return f'- {name}: the picture is in this message, but its file could not be saved.'
            return f'- {name}: could not be fetched, so ask for it again if you need it.'

    def _fetch(self, url: str, name: str) -> str:
        """Saved under a name of its own, so two files called the same do not clash."""
        safe = re.sub(r'[^\w.-]+', '-', Path(name).name).strip('.-') or 'file'
        relative = Path(self.DIR) / f'{uuid.uuid4().hex[:8]}-{safe}'
        target = self._cwd / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(url, timeout=self.TIMEOUT_SECONDS) as response:
            data = response.read(self.MAX_BYTES + 1)
        if len(data) > self.MAX_BYTES:
            raise ValueError(f'{name} is larger than {self.MAX_BYTES} bytes')
        target.write_bytes(data)
        return str(relative)

    def _ignored(self) -> None:
        """`.attachments/` in this tree's own exclude file, so the work
        committed after each reply never carries the files."""
        try:
            found = subprocess.run(
                ['git', '-C', str(self._cwd), 'rev-parse', '--git-path', 'info/exclude'],
                capture_output=True, text=True, check=True, timeout=10,
            ).stdout.strip()
        except (OSError, subprocess.SubprocessError):
            logger.warning('attached files: %s is not a git tree', self._cwd, exc_info=True)
            return
        exclude = Path(found) if Path(found).is_absolute() else self._cwd / found
        pattern = f'/{self.DIR}/'
        current = exclude.read_text() if exclude.exists() else ''
        if pattern not in current.splitlines():
            exclude.parent.mkdir(parents=True, exist_ok=True)
            exclude.write_text(current + ('' if current.endswith('\n') or not current else '\n') + pattern + '\n')
