"""`mark_test_case` — a test case on the work's QA checklist passed or failed, as the agent testing it saw."""

from __future__ import annotations

from typing import ClassVar, Literal
from uuid import UUID

from pydantic import Field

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

__all__ = ['MarkTestCaseTool']


class MarkTestCaseTool(StudioTool):
    name: ClassVar[str] = 'mark_test_case'
    description: ClassVar[str] = (
        "Mark one test case on this ticket's or chat's QA checklist passed or failed, once you have run it yourself. "
        '`note` says what you saw: for a failure, what went wrong, as the teammate who fixes it reads it. '
        '`screenshots` are ids `use_preview` answered with, kept as evidence. Read the case ids with '
        '`read_test_cases`. Once every case passes, the ticket moves on by itself when its review and CI pass.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (Needs.PROJECT, Needs.SUBJECT)
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        case_id: UUID
        result: Literal['passed', 'failed']
        note: str = Field(default='', max_length=4000)
        screenshots: list[str] = Field(default_factory=list, max_length=5)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.services import TaskMutationError
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        checklist = QaChecklistService()
        case = checklist.reachable(ctx.subject).filter(pk=args.case_id).first()
        if case is None:
            return ToolResult.refused('not_found', 'No test case with that id is on this checklist.')
        try:
            case = checklist.mark(
                case, result=args.result, note=args.note, agent_slug=ctx.agent_slug,
                shot_ids=args.screenshots, shots_by=ctx.user, shots_for=str(ctx.subject.pk),
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        progress = checklist.progress(case.task or case.ticket or ctx.subject)
        return ToolResult.ok(
            text=f'Marked "{case.title}" {case.result}. {progress.passed} of {progress.total} passed, '
            f'{progress.failed} failed.',
            # The entry in the case's history, for the card to find the screenshots kept with this mark.
            mark=str(case.marks.values_list('pk', flat=True).first()),
        )
