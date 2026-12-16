"""`CodeNoteTool` — the review comments on the work's change."""

from __future__ import annotations

from typing import Any

from studio.agent.tools.knowledge.support.review_note_tool import ReviewNoteTool

__all__ = ['CodeNoteTool']


class CodeNoteTool(ReviewNoteTool):
    NONE_OPEN = 'The change has no open review comments.'
    READ_TOOL = 'read_code_notes'

    @staticmethod
    def service() -> Any:
        from apps.sprints.services.checks.code_note_service import CodeNoteService

        return CodeNoteService()
