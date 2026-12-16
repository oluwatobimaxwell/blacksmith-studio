"""`PageWrite` — a change written into the document open beside the chat rather than saved: the parts given, where on
the page the first of them lands, and the editor it is for, for the person to check and save."""

from __future__ import annotations

from typing import Any

from studio.agent.tools.base import ToolResult

__all__ = ['PageWrite']


class PageWrite:
    @staticmethod
    def of(parts: dict[str, Any], sections: dict[str, str], view: dict[str, Any]) -> ToolResult:
        """`sections` names where each part lands, in the order the page reads; the page goes to the first part given."""
        section = next(sections[part] for part in sections if part in parts)
        return ToolResult.ok(write={**parts, 'section': section, 'view': view})

    @staticmethod
    def invalid(problem: str) -> ToolResult:
        """The refusal of a part that would not save as written, saying how to fix it."""
        return ToolResult.refused('invalid_write', problem)
