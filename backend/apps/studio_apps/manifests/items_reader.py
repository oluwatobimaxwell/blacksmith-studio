"""`ItemsReader`: checking the tools and skills a manifest says an app adds, saying what to fix in the developer's
words."""

from __future__ import annotations

import re
from typing import Any, ClassVar

from apps.studio_apps.exceptions import AppRefused

__all__ = ['ItemsReader']


class ItemsReader:
    """Both are optional lists of a name and what it does. A tool is named as the agent calls it (`create_roadmap`), a
    skill as it is asked for (`plan-quarter`)."""

    NAMES: ClassVar[dict[str, re.Pattern[str]]] = {
        'tools': re.compile(r'^[a-z][a-z0-9_]{0,63}$'),
        'skills': re.compile(r'^[a-z0-9][a-z0-9-]{0,63}$'),
    }
    EXAMPLES: ClassVar[dict[str, str]] = {'tools': 'create_roadmap', 'skills': 'plan-quarter'}
    MOST: ClassVar[int] = 50
    LONGEST: ClassVar[int] = 300

    def read(self, adds: Any) -> None:
        for kind, pattern in self.NAMES.items():
            self._items(kind, (adds or {}).get(kind), pattern)

    def _items(self, kind: str, items: Any, pattern: re.Pattern[str]) -> None:
        if items is None:
            return
        if not isinstance(items, list) or len(items) > self.MOST:
            raise AppRefused(f'The manifest\'s "adds.{kind}" must be a list of at most {self.MOST}.')
        names = set()
        for item in items:
            name = item.get('name') if isinstance(item, dict) else None
            if not isinstance(name, str) or not pattern.match(name):
                raise AppRefused(f'Each of "adds.{kind}" needs a lowercase "name", such as "{self.EXAMPLES[kind]}".')
            if name in names:
                raise AppRefused(f'"adds.{kind}" names "{name}" twice.')
            names.add(name)
            description = item.get('description')
            if not isinstance(description, str) or not description.strip() or len(description) > self.LONGEST:
                raise AppRefused(
                    f'"{name}" in "adds.{kind}" needs a "description" of at most {self.LONGEST} characters.'
                )
