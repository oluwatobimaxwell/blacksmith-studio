"""`save_test_cases` — test cases added to the work's QA checklist, in the session running on it."""

from __future__ import annotations

from typing import ClassVar

from utils.plural import plural

from studio.agent.tools.base import (
    Effect,
    Needs,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.knowledge.support import TestCase

__all__ = ['SaveTestCasesTool']


class SaveTestCasesTool(StudioTool):
    name: ClassVar[str] = 'save_test_cases'
    description: ClassVar[str] = (
        "Add test cases to this ticket's or chat's QA checklist, after the ones already there, for the developer to "
        "run. In a chat that works tickets, give each case the `ticket` it checks, by its code, so it shows on that "
        'ticket too.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (Needs.PROJECT, Needs.SUBJECT)
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        cases: list[TestCase]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.services import TaskMutationError, TaskRunService
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
        from services.developer.qa import TestCaseDraft

        drafts = TestCaseDraft.from_answer(args.model_dump())
        if not drafts:
            return ToolResult.said('No test cases were given. Send `cases`, each with a title, steps and what should happen.', 400)
        run = TaskRunService().live_run_for(ctx.subject)
        if run is None:
            return ToolResult.said(f'No session is running on this {ctx.what}, so nothing was saved.', 409)
        try:
            added = QaChecklistService().write_round(run, drafts)
        except TaskMutationError as exc:
            return ToolResult.said(str(exc), 409)
        return ToolResult.said(f"Saved {plural(added, 'test case')} to the {ctx.what}'s QA checklist.")
