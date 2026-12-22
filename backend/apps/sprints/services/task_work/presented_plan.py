"""`PresentedPlan` — a plan the agent presented with `ExitPlanMode`, kept on the trail as JSON, read back as words."""

from __future__ import annotations

import json

__all__ = ['PresentedPlan']


class PresentedPlan:
    @classmethod
    def as_text(cls, line: str) -> str:
        """The plan as the agent wrote it, or the line as kept when it is not one."""
        plan = cls.plan(line)
        return f'The plan I presented:\n\n{plan}' if plan else line

    @staticmethod
    def plan(line: str) -> str:
        """The plan's own words, or '' when the line is not one."""
        try:
            presented = json.loads(line)
        except (TypeError, ValueError):
            return ''
        plan = presented.get('plan') if isinstance(presented, dict) else None
        return plan.strip() if isinstance(plan, str) else ''
