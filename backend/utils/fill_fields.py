"""`fill_fields('Hi {first_name}', {'first_name': 'Ada'})` → `Hi Ada`. A field it has no value for,
or any other brace, stays as written."""

from __future__ import annotations

import re

__all__ = ['fill_fields']

FIELD = re.compile(r'\{(\w+)\}')


def fill_fields(text: str, values: dict[str, str]) -> str:
    return FIELD.sub(lambda match: values.get(match.group(1), match.group(0)), text)
