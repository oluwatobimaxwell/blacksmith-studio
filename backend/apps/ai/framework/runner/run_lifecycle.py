"""`RunLifecycle` — status transitions + token rollup for one
`AgentRun`. Owns every write to the run row so the runner's loop
stays declarative."""

from __future__ import annotations

from typing import TYPE_CHECKING

from django.db.models import F

from apps.ai.models import AgentRun, AgentRunStatus

if TYPE_CHECKING:
    pass


class RunLifecycle:
    def __init__(self, run: AgentRun) -> None:
        self._run = run

    def mark_running(self) -> None:
        AgentRun.objects.filter(pk=self._run.pk).update(
            status=AgentRunStatus.RUNNING, error_message='',
        )
        self._run.refresh_from_db(fields=['status', 'error_message'])

    def mark_idle(self) -> None:
        AgentRun.objects.filter(pk=self._run.pk).update(
            status=AgentRunStatus.IDLE,
        )
        self._run.refresh_from_db(fields=['status'])

    def reset(self) -> None:
        """Back to idle *and* clear any error left by a crashed turn.

        `mark_idle` deliberately leaves `error_message` alone — a run
        that finished normally has nothing to clear. Callers reusing a
        run whose previous turn died need both, and did it with their own
        `.update()` before this existed.
        """
        AgentRun.objects.filter(pk=self._run.pk).update(
            status=AgentRunStatus.IDLE, error_message='',
        )
        self._run.refresh_from_db(fields=['status', 'error_message'])

    def mark_failed(self, message: str) -> None:
        AgentRun.objects.filter(pk=self._run.pk).update(
            status=AgentRunStatus.FAILED, error_message=message,
        )
        self._run.refresh_from_db(fields=['status', 'error_message'])

    def roll_up_tokens(
        self, input_tokens: int, output_tokens: int,
    ) -> None:
        AgentRun.objects.filter(pk=self._run.pk).update(
            total_input_tokens=F('total_input_tokens') + input_tokens,
            total_output_tokens=F('total_output_tokens') + output_tokens,
        )
        self._run.refresh_from_db(
            fields=['total_input_tokens', 'total_output_tokens'],
        )
