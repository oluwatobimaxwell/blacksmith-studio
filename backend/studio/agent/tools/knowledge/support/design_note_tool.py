"""`DesignNoteTool` — the design review's notes on the work."""

from __future__ import annotations

from typing import Any

from studio.agent.tools.knowledge.support.review_note_tool import ReviewNoteTool

__all__ = ['DesignNoteTool']


class DesignNoteTool(ReviewNoteTool):
    NONE_OPEN = 'The design review has no open notes.'
    READ_TOOL = 'read_design_notes'

    @staticmethod
    def service() -> Any:
        from apps.sprints.services.checks.design_note_service import DesignNoteService

        return DesignNoteService()
