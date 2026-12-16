"""`ToolSchema` — the JSON schema a studio tool's arguments are shown to the agent with."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel

from studio.agent.tools.base.clearable import CLEARABLE

__all__ = ['ToolSchema']


class ToolSchema:
    @classmethod
    def of(cls, arguments: type[BaseModel]) -> dict[str, Any]:
        """The model's schema without the titles pydantic adds, and an optional argument shown as its own type rather
        than as that type or null, in nested models as well."""
        schema = arguments.model_json_schema()
        definitions = schema.pop('$defs', {})
        schema.pop('title', None)
        schema['properties'] = {
            name: cls._property(cls._inlined(each, definitions)) for name, each in schema.get('properties', {}).items()
        }
        return schema

    @classmethod
    def _inlined(cls, schema: Any, definitions: dict[str, Any]) -> Any:
        """The schema with every `$ref` to a definition (an enum, a nested model) written out where it is used, for
        providers that do not follow references."""
        if isinstance(schema, list):
            return [cls._inlined(each, definitions) for each in schema]
        if not isinstance(schema, dict):
            return schema
        reference = schema.get('$ref', '')
        if reference.startswith('#/$defs/'):
            target = dict(definitions[reference.removeprefix('#/$defs/')])
            target.pop('title', None)
            rest = {key: value for key, value in schema.items() if key != '$ref'}
            return cls._inlined({**target, **rest}, definitions)
        inlined = {key: cls._inlined(value, definitions) for key, value in schema.items()}
        if isinstance(inlined.get('properties'), dict):
            inlined['properties'] = {name: cls._property(each) for name, each in inlined['properties'].items()}
        return inlined

    @staticmethod
    def _property(schema: dict[str, Any]) -> dict[str, Any]:
        schema = {key: value for key, value in schema.items() if key != 'title'}
        clearable = schema.pop(CLEARABLE, False)
        variants = schema.get('anyOf')
        if variants and {'type': 'null'} in variants and len(variants) == 2:
            schema.pop('anyOf')
            schema = {**next(each for each in variants if each != {'type': 'null'}), **schema}
            if schema.get('default') is None:
                schema.pop('default', None)
            if clearable:
                schema['type'] = [schema['type'], 'null']
        return schema
