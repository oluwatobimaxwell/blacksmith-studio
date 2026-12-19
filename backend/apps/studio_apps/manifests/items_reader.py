"""`ItemsReader`: checking the tools and skills a manifest says an app adds, saying what to fix in the developer's
words."""

from __future__ import annotations

import re
from collections.abc import Collection
from typing import Any, ClassVar

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models.enums.tool_caller import ToolCaller

__all__ = ['ItemsReader']


class ItemsReader:
    """Both are optional lists of a name and what it does. A tool is named as the agent calls it (`create_roadmap`)
    and its backend gives it, so one needs a `server`; a skill is named as it is asked for (`plan-quarter`), and is a
    Markdown file of the bundle under `skills/`."""

    NAMES: ClassVar[dict[str, re.Pattern[str]]] = {
        'tools': re.compile(r'^[a-z][a-z0-9_]{0,63}$'),
        'skills': re.compile(r'^[a-z0-9][a-z0-9-]{0,63}$'),
    }
    EXAMPLES: ClassVar[dict[str, str]] = {'tools': 'create_roadmap', 'skills': 'plan-quarter'}
    MOST: ClassVar[int] = 50
    LONGEST: ClassVar[int] = 300
    #: The tool Studio gives every app with skills, which no app's own tool takes.
    READ_SKILL: ClassVar[str] = 'read_skill'

    def read(self, raw: dict[str, Any], files: Collection[str]) -> None:
        adds = raw.get('adds') or {}
        tools = self._items('tools', adds.get('tools'))
        skills = self._items('skills', adds.get('skills'))
        if tools and not raw.get('server'):
            raise AppRefused('"adds.tools" are given by the app\'s backend: add a "server" to the manifest.')
        for tool in tools:
            self._tool(tool)
        for skill in skills:
            self._skill(skill, files)

    def _items(self, kind: str, items: Any) -> list[dict[str, Any]]:
        if items is None:
            return []
        if not isinstance(items, list) or len(items) > self.MOST:
            raise AppRefused(f'The manifest\'s "adds.{kind}" must be a list of at most {self.MOST}.')
        names = set()
        for item in items:
            name = item.get('name') if isinstance(item, dict) else None
            if not isinstance(name, str) or not self.NAMES[kind].match(name):
                raise AppRefused(f'Each of "adds.{kind}" needs a lowercase "name", such as "{self.EXAMPLES[kind]}".')
            if name in names:
                raise AppRefused(f'"adds.{kind}" names "{name}" twice.')
            names.add(name)
            description = item.get('description')
            if not isinstance(description, str) or not description.strip() or len(description) > self.LONGEST:
                raise AppRefused(
                    f'"{name}" in "adds.{kind}" needs a "description" of at most {self.LONGEST} characters.'
                )
        return items

    def _tool(self, tool: dict[str, Any]) -> None:
        if tool['name'] == self.READ_SKILL:
            raise AppRefused(f'"{self.READ_SKILL}" is Studio\'s own tool: give yours another name.')
        callers = tool.get('callers')
        if callers is None:
            return
        if not isinstance(callers, list) or not callers or not set(callers) <= set(ToolCaller.values):
            raise AppRefused(
                f'"callers" of "{tool["name"]}" must list who may call it: "agent", "screen", or both.'
            )

    @staticmethod
    def _skill(skill: dict[str, Any], files: Collection[str]) -> None:
        file = skill.get('file')
        if not isinstance(file, str) or not file.startswith('skills/') or not file.endswith('.md'):
            raise AppRefused(f'"{skill["name"]}" in "adds.skills" needs a "file": Markdown under "skills/".')
        if file not in files:
            raise AppRefused(f'The bundle has no "{file}", which "{skill["name"]}" in "adds.skills" names.')
