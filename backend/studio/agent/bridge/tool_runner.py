"""`ToolRunner` — a studio tool run for one call, with the workspace's plan or standing saying no turned into the
sentence the app would show. Every surface runs studio tools through it."""

from __future__ import annotations

from typing import Any

from studio.agent.tools.base import StudioContext, StudioTool, ToolResult

__all__ = ['ToolRunner']


class ToolRunner:
    @staticmethod
    def run(tool: StudioTool, ctx: StudioContext, arguments: dict[str, Any]) -> ToolResult:
        from apps.billing.exceptions import BILLING_REFUSALS
        from apps.billing.quota_resolution import describe_refusal

        try:
            return tool.call(ctx, arguments)
        except BILLING_REFUSALS as exc:
            return ToolResult.refused(exc.code, describe_refusal(exc))
