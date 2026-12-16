"""`Clearable` — an argument the agent may leave out to keep what is there, or send as null to clear it."""

from __future__ import annotations

from typing import Any

from pydantic import Field

__all__ = ['Clearable']

#: The schema mark `ToolSchema` reads to keep null among the argument's types.
CLEARABLE = 'clearable'


def Clearable(**field: Any) -> Any:  # noqa: N802 — used where a field is declared, like pydantic's `Field`
    """Read it with `model_fields_set`: an argument left out is not in it, one sent as null is."""
    return Field(default=None, json_schema_extra={CLEARABLE: True}, **field)
