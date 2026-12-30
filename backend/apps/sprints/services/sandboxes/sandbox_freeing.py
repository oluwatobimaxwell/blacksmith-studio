"""`SandboxFreeing` — a person freeing one of a project's sandboxes, from a chat waiting for a machine."""

from __future__ import annotations

from typing import TYPE_CHECKING

from django.db import transaction

from apps.sandboxes.enums import LIVE_SANDBOX_STATES
from apps.sandboxes.models import Sandbox
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.sandboxes.sandbox_say import SandboxSay

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.sprints.services.actor import ActorContext

__all__ = ['SandboxFreeing']

GONE = 'That sandbox is no longer running.'
BUSY = 'An agent is working in it. Stop its turn to free it.'


class SandboxFreeing:
    """Free a sandbox at once when nothing works in it, its work kept for its chat or ticket to come back to. One an
    agent's turn is running in is freed only when the person says to stop that turn: the turn ends the way Stop ends
    it, pushing what it changed, and its sandbox is then put down. Either way, the run waiting longest gets the
    machine."""

    #: Long enough for a stopped turn to push its changes and let go of its sandbox, which is put down then.
    AFTER_STOP_SECONDS = 30

    def free(self, *, actor: 'ActorContext', project: 'Project', sandbox_id, stop_turn: bool) -> str:
        """`freeing`, or `stopping` when it stopped a turn first. Raises `TaskMutationError` with what to tell the
        person when it may not."""
        from apps.sandboxes.tasks import free_sandbox

        record = (
            Sandbox.objects.filter(project=project, pk=sandbox_id, state__in=LIVE_SANDBOX_STATES)
            .select_related('project', 'task', 'session').first()
        )
        if record is None:
            raise TaskMutationError(GONE)
        subject = record.task or record.session
        run = TaskRunService.live_run_for(subject) if subject is not None else None
        refusal = SandboxSay(actor.user).refusal(record, run)
        if refusal:
            raise TaskMutationError(refusal)
        if not SandboxSay.is_busy(record, run):
            transaction.on_commit(lambda: free_sandbox.delay(sandbox_id=str(record.pk)))
            return 'freeing'
        if not stop_turn:
            raise TaskMutationError(BUSY)
        TaskRunService().stop(actor=actor, task=subject)
        transaction.on_commit(lambda: free_sandbox.apply_async(
            kwargs={'sandbox_id': str(record.pk)}, countdown=self.AFTER_STOP_SECONDS,
        ))
        return 'stopping'
