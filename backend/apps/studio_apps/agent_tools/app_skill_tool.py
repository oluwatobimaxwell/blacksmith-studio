"""`AppSkillTool` — the tool Studio gives an app with skills, which reads the agent one of them."""

from __future__ import annotations

from typing import Any

from apps.studio_apps.manifests import ItemsReader
from apps.studio_apps.models import AppVersion

__all__ = ['AppSkillTool']


class AppSkillTool:
    NAME = ItemsReader.READ_SKILL

    def definition(self, version: AppVersion) -> dict[str, Any]:
        declared = version.declared
        skills = [skill for skill in declared.skills if skill.name in version.skills]
        listed = '; '.join(f'`{skill.name}`: {skill.description}' for skill in skills)
        return {
            'name': self.NAME,
            'description': f"Reads one of {declared.name}'s skills, which teach how to do something with it. {listed}",
            'inputSchema': {
                'type': 'object',
                'properties': {'name': {'type': 'string', 'enum': [skill.name for skill in skills]}},
                'required': ['name'],
            },
            'annotations': {'readOnlyHint': True},
        }

    def answer(self, version: AppVersion, arguments: dict[str, Any]) -> dict[str, Any]:
        """The skill's Markdown, as an MCP tool result."""
        text = version.skills.get(str(arguments.get('name') or ''))
        if text is None:
            return {'content': [{'type': 'text', 'text': 'This app has no skill by that name.'}], 'isError': True}
        return {'content': [{'type': 'text', 'text': text}], 'isError': False}
