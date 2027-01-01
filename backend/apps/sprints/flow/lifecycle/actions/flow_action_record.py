"""`FlowActionRecord` — a ticket's lifecycle as rows: one `FlowActionRun` per action a step runs, queued together with
the move, then claimed and finished one by one."""

from __future__ import annotations

from django.utils import timezone

from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, ProjectSession


class FlowActionRecord:
    #: What a run that failed on an error on our side says; the error itself goes to the log.
    BROKE = 'This step stopped on an error on our side.'

    def queue(self, actions: list[BaseAction], step: FlowStep, *, moment: str) -> list[FlowActionRun]:
        return FlowActionRun.objects.bulk_create(
            FlowActionRun(
                task=step.task,
                moment=moment,
                from_status=step.source,
                to_status=step.target,
                action=type(action).__name__,
                kind=action.kind,
                summary=action.summary,
                resumes=step.resumes,
                resume_note=step.resume_note,
            )
            for action in actions
        )

    @staticmethod
    def claim(run: FlowActionRun) -> bool:
        """Mark it running, if it is still queued: only one worker ever runs it."""
        now = timezone.now()
        claimed = FlowActionRun.objects.filter(pk=run.pk, status=FlowActionRunStatus.QUEUED).update(
            status=FlowActionRunStatus.RUNNING, started_at=now, updated_at=now
        )
        if claimed:
            run.status, run.started_at = FlowActionRunStatus.RUNNING, now
        return bool(claimed)

    def finish(self, run: FlowActionRun, status: str, *, chat: ProjectSession | None = None, message: str = '') -> None:
        """`chat`, for an agent's run: the chat it started or works in. Kept when not given, so an agent's run
        finishing as its turn ends keeps its link."""
        run.status, run.finished_at, run.message = status, timezone.now(), message
        run.chat = chat or run.chat
        run.save(update_fields=['status', 'finished_at', 'chat', 'message', 'updated_at'])

    def fail(self, run: FlowActionRun, *, message: str) -> None:
        """Finished as failed, and its ticket dealt with as `FailedStageRun` says: an agent's part of an automatic stage
        tried again, or its ticket handed to its owner, never left parked. Every failed run ends here."""
        from apps.sprints.flow.lifecycle.actions.failed_stage_run import FailedStageRun

        self.finish(run, FlowActionRunStatus.FAILED, message=message)
        FailedStageRun().after(run)

    def reporting(self, run: FlowActionRun, status: str, result: ActionResult) -> None:
        """Its stage agent's part ended as `status`; the run waits while the chat's own agent says so."""
        run.report_status = status
        run.save(update_fields=['report_status', 'updated_at'])
        self.wait(run, result)

    @staticmethod
    def wait(run: FlowActionRun, result: ActionResult) -> None:
        """Running, linked to the chat and the turn under way in it that it waits for: a running run with a chat is
        waiting on its agent."""
        from apps.sprints.services.runs.task_run_service import TaskRunService

        run.chat, run.message, run.waits_out = result.chat, result.message, result.waits_out
        run.turn = TaskRunService.live_run_for(result.chat)
        run.save(update_fields=['chat', 'turn', 'message', 'waits_out', 'updated_at'])
