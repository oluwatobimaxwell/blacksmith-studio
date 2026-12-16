"""`VariableReferenceSyntax` — how a variable's value refers to the environment it deploys to and to other variables:
`http://localhost:{env.configs.services.api.port}`, `{env.variables.API_KEY}`; `{{` writes a `{`."""

from __future__ import annotations

import re
from typing import Callable

from apps.previews.services.variables.variable_reference import VariableReference

__all__ = ['VariableReferenceSyntax']

#: `{{`, or a reference: `{env.` up to its closing brace.
TOKEN = re.compile(r'\{\{|\{(env\.[^{}\s]*)\}')
#: Anything else that starts like a reference and is not one: `{env.` never closed, or holding a space or a brace.
BROKEN = re.compile(r'(?<!\{)\{env\.(?![^{}\s]*\})')
VARIABLE = re.compile(r'^[A-Z_][A-Z0-9_]{0,127}$')
SERVICE = re.compile(r'^[A-Za-z0-9][A-Za-z0-9_.-]*$')
#: What `{env.configs.<field>}` and `{env.configs.services.<service>.<field>}` may name.
ENVIRONMENT_FIELDS = ('name', 'kind', 'branch')
SERVICE_FIELDS = ('url', 'host', 'port', 'target_port', 'internal_url')


class VariableReferenceSyntax:
    """The written form only: whether each reference names something an environment can have. Whether this one has it
    is known when it deploys."""

    @staticmethod
    def has_references(value: str) -> bool:
        return any(match.group(1) for match in TOKEN.finditer(value))

    @staticmethod
    def find(value: str) -> list[VariableReference]:
        return [VariableReference(match.group(1)) for match in TOKEN.finditer(value) if match.group(1)]

    @staticmethod
    def substitute(value: str, lookup: Callable[[VariableReference], str]) -> str:
        """Each reference swapped for what `lookup` gives it, and each `{{` for a `{`."""
        return TOKEN.sub(lambda match: lookup(VariableReference(match.group(1))) if match.group(1) else '{', value)

    @classmethod
    def problem(cls, value: str) -> str:
        """What is wrong with how its references are written, in a sentence; empty when nothing is."""
        broken = BROKEN.search(value)
        if broken:
            return f'"{value[broken.start():broken.start() + 30]}" is not a whole reference: close it with }}, or write {{{{ for a brace.'
        for reference in cls.find(value):
            if not cls._is_known(reference):
                return (
                    f'{{{reference.text}}} names nothing a variable can refer to. Use {{env.variables.NAME}}, '
                    f'{{env.configs.{"|".join(ENVIRONMENT_FIELDS)}}} or {{env.configs.services.SERVICE.{"|".join(SERVICE_FIELDS)}}}.'
                )
        return ''

    @staticmethod
    def _is_known(reference: VariableReference) -> bool:
        if reference.namespace == 'variables':
            return bool(VARIABLE.match(reference.variable))
        if reference.is_service_config:
            return bool(SERVICE.match(reference.service)) and reference.field in SERVICE_FIELDS
        return reference.is_environment_config and reference.field in ENVIRONMENT_FIELDS
