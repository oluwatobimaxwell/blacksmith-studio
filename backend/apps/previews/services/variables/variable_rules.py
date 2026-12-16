"""What a variable may be called and hold, for each target."""

from __future__ import annotations

import re

from apps.previews.enums import VariableTarget
from apps.previews.services.errors import PreviewVariableInvalid
from apps.previews.services.messages import PreviewMessages
from apps.previews.services.variables.variable_reference_syntax import VariableReferenceSyntax

__all__ = ['VariableRules']


class VariableRules:
    NAME = re.compile(r'^[A-Z_][A-Z0-9_]{0,127}$')
    MAX_VALUE_BYTES = 32 * 1024
    FRONTEND_PREFIX = 'VITE_'

    def __init__(self, managed: dict[str, frozenset[str]]) -> None:
        self._managed = managed

    def check(self, *, target: str, key: str, value: str, is_secret: bool) -> None:
        if not self.NAME.match(key):
            raise PreviewVariableInvalid(PreviewMessages.VARIABLE_NAME)
        if key in self._managed.get(target, frozenset()):
            raise PreviewVariableInvalid(PreviewMessages.VARIABLE_MANAGED)
        if target == VariableTarget.FRONTEND:
            if not key.startswith(self.FRONTEND_PREFIX):
                raise PreviewVariableInvalid(PreviewMessages.FRONTEND_PREFIX)
            if is_secret:
                raise PreviewVariableInvalid(PreviewMessages.FRONTEND_SECRET, field='is_secret')
        if len(value.encode('utf-8')) > self.MAX_VALUE_BYTES:
            raise PreviewVariableInvalid(PreviewMessages.VARIABLE_TOO_LONG, field='value')
        if target == VariableTarget.COMPOSE:
            problem = VariableReferenceSyntax.problem(value)
            if problem:
                raise PreviewVariableInvalid(problem, field='value')
            if any(reference.variable == key for reference in VariableReferenceSyntax.find(value)):
                raise PreviewVariableInvalid(f'{key} cannot refer to itself.', field='value')
