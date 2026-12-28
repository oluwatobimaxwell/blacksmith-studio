"""`use_preview` — the site this work is shown on, opened in a browser, a few steps taken on it, and what it shows."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from studio.agent.tools.base import (
    Needs,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolImage,
    ToolResult,
    checked,
)
from studio.agent.tools.knowledge.support import PreviewStep

__all__ = ['UsePreviewTool']


class UsePreviewTool(StudioTool):
    name: ClassVar[str] = 'use_preview'
    description: ClassVar[str] = (
        "Open the site this ticket's or chat's work is shown on in a fresh browser, take `steps` on it in order, and "
        'see it: a screenshot, its address, title and text, the errors it logged, and the step that failed, if one '
        'did. Each call starts again from the home page with nothing remembered, so send the whole path to what you '
        'check. Steps: `go` to a path such as /settings; `click` a button, link or text by what it reads; `type` '
        '`text` into a field by its label or placeholder; `press` a key such as Enter; `wait` for some text to show. '
        "Start a `target` with css= to name an element by a CSS selector instead. Without `port` it opens the work's "
        'deployed preview. With `port`, it opens the app you started in your own sandbox on that port, as '
        'http://localhost:<port>: start it in the background first, listening on 0.0.0.0. The answer has a screenshot '
        'id to pass to `mark_test_case` as evidence. When you are trying a test case, pass its id as `case_id` so '
        'the people watching see which case it is.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (Needs.PROJECT, Needs.SUBJECT)

    class Arguments(ToolArguments):
        steps: list[PreviewStep] = Field(default_factory=list, max_length=25)
        port: int | None = Field(default=None, ge=1024, le=65535)
        case_id: str = ''

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.services.checks.preview_visit import PreviewVisit

        visit = PreviewVisit(
            ctx.project, ctx.subject, user=ctx.user, session=ctx.session, ticket=self._ticket(ctx, args.case_id)
        )
        seen = visit.take([step.model_dump() for step in args.steps], port=args.port)
        if seen.png is None:
            return ToolResult.said(seen.words(), 409)
        return ToolResult.shown(seen.words(), ToolImage.png(seen.png), **seen.card())

    @staticmethod
    def _ticket(ctx: StudioContext, case_id: str):
        """The ticket under test: the one the case belongs to, else the one Flow asked this turn about, else none."""
        from apps.sprints.models import Task
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
        from apps.sprints.services.runs.stage_turn import StageTurn

        case = QaChecklistService.reachable(ctx.subject).filter(pk=case_id).first() if case_id else None
        if case is not None and (case.task or case.ticket) is not None:
            return case.task or case.ticket
        stage = StageTurn.of(ctx.turn)
        if stage is None or not stage.task_id:
            return None
        return Task.objects.filter(pk=stage.task_id, sprint__project=ctx.project).first()
