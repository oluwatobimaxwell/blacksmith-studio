"""`read_test_cases` — the test cases already on the work's QA checklist."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import (
    Needs,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)

__all__ = ['ReadTestCasesTool']


class ReadTestCasesTool(StudioTool):
    name: ClassVar[str] = 'read_test_cases'
    description: ClassVar[str] = (
        "Read the test cases already on this ticket's or chat's QA checklist: each with its id, the ticket it checks "
        'in a chat, and how it was last run. Takes no arguments.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (Needs.PROJECT, Needs.SUBJECT)

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        checklist = QaChecklistService()
        known = [f'{checklist.as_known(case)}\n  Id: {case.pk}' for case in checklist.cases(ctx.subject)]
        return ToolResult.said('\n\n'.join(known) if known else 'The checklist has no test cases yet.')
