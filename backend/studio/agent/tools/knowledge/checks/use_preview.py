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
        'Start a `target` with css= to name an element by a CSS selector instead. The answer has a screenshot id to '
        'pass to `mark_test_case` as evidence.'
    )
    surfaces = frozenset({Surface.CODE})
    needs = (Needs.PROJECT, Needs.SUBJECT)

    class Arguments(ToolArguments):
        steps: list[PreviewStep] = Field(default_factory=list, max_length=25)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.services.checks.preview_visit import PreviewVisit

        visit = PreviewVisit(ctx.project, ctx.subject, user=ctx.user)
        seen = visit.take([step.model_dump() for step in args.steps])
        if seen.png is None:
            return ToolResult.said(seen.words(), 409)
        return ToolResult.shown(seen.words(), ToolImage.png(seen.png))
