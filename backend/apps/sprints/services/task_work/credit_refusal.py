"""`CreditRefusal` — a run billing stopped, and the way past it."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import TaskRun, TaskRunState

__all__ = ['CreditRefusal']

NO_CREDIT = 'There is not enough credit left to run this.'


class CreditRefusal:
    """Ends a run the payer could not cover, saying which limit it hit.

    The run keeps the lever that moves the limit rather than whether
    the reader may pull it: the same run is read by the owner and by
    whoever holds the wallet, and only the page knows which one is
    looking.
    """

    def __init__(self, runs: Any) -> None:
        self._runs = runs

    def settle(self, run: TaskRun) -> str:
        from apps.billing.quota_resolution import TOP_UP, describe_quota, quota_action
        from services.developer.spend import Spend

        from apps.sprints.services.task_work.step_context import StepContext

        short = Spend.on(StepContext.project(run), user=StepContext.owner(run)).shortfall()
        message = describe_quota(short) if short else NO_CREDIT
        action = quota_action(short) if short else TOP_UP
        self._runs.mark(run, TaskRunState.FAILED, message=message, blocked_action=action)
        return message
