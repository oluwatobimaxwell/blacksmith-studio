"""`PresentedPlan` — a plan the agent presented with `ExitPlanMode`, kept on the trail as JSON, read back as words."""

from __future__ import annotations

import json

__all__ = ['PresentedPlan']


class PresentedPlan:
    @staticmethod
    def as_text(line: str) -> str:
        """The plan as the agent wrote it, or the line as kept when it is not one."""
        try:
            presented = json.loads(line)
        except (TypeError, ValueError):
            return line
        plan = presented.get('plan') if isinstance(presented, dict) else None
        return f'The plan I presented:\n\n{plan.strip()}' if isinstance(plan, str) and plan.strip() else line
