"""`BranchSync` — a ticket's or a project session's sandbox against its branch on GitHub, and bringing the two in step."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from django.core.cache import cache
from django.utils import timezone

from apps.sandboxes.models import Sandbox

if TYPE_CHECKING:
    from services.developer.container import AgentSandbox, BranchState

__all__ = ['BranchSync']

logger = logging.getLogger(__name__)

#: Long enough for a page opened between turns; a state is read again after every turn anyway.
KEEP_SECONDS = 3_600
#: Two histories git cannot put together without a merge, which is the teammate's to make.
DIVERGED = 'The machine and GitHub have both moved on. Ask the teammate to merge them.'


class BranchSync:
    """Read in the sandbox, where the work is, rather than from GitHub: one exec and a fetch through the git gate,
    which GitHub's API limits do not count. Read on the worker with the sandbox's tree (`MachineReads`), kept in
    Redis and sent on the project's channel as it changes."""

    # ── read by the page ─────────────────────────────────────────────

    def snapshot(self, task: Any, machine: Sandbox | None) -> dict[str, Any]:
        """The last state read of `machine`, the ticket's running one, or none: with no sandbox running, there is
        nothing to be in step with."""
        kept = cache.get(self._key(task.pk)) if machine is not None else None
        if kept is not None and kept.get('sandbox_id') == str(machine.pk):
            return kept
        return self._shape(task, machine, state=None)

    def refusal(self, task: Any, machine: Sandbox | None) -> str:
        """Why a sync cannot start now, or '', asked by the endpoint before it queues and by the worker before it
        acts. Whether the two histories can be put together is only known once the machine is read, on the worker."""
        from apps.sprints.models import RunPhase
        from apps.sprints.services import TaskRunService

        if machine is None:
            return 'No machine is running for this work.'
        run = TaskRunService.live_run_for(task)
        if run is not None and run.phase != RunPhase.READY:
            return 'Sync once the teammate has finished this reply.'
        return ''

    # ── on the worker ────────────────────────────────────────────────

    def read(self, task: Any) -> dict[str, Any]:
        """Read the sandbox now, keep it and send it. Never raises: a sandbox going away mid-read is ordinary."""
        from apps.sandboxes.services.sandbox_service import SandboxService

        machine = self.machine(task)
        if machine is None:
            return self._send(task, self._shape(task, None, state=None))
        try:
            box = SandboxService.attach(machine)
            with SandboxService.through_gate(machine) as url:
                state = box.branch_state(url, self.branch(task))
        except Exception:
            logger.warning('sandbox: could not read the branch of %s', machine.pk, exc_info=True)
            state = None
        return self._send(task, self._shape(task, machine, state=state))

    def sync(self, task: Any) -> dict[str, Any]:
        """Bring the sandbox and GitHub in step, then read it again: what was not committed is committed as the
        teammate's, commits only here are pushed, and commits only on GitHub are taken when they add on top.
        Never raises; why it could not is sent with the state."""
        from apps.sandboxes.services.sandbox_service import SandboxService

        machine = self.machine(task)
        error = self.refusal(task, machine)
        state = None
        if not error:
            branch = self.branch(task)
            try:
                box = SandboxService.attach(machine)
                with SandboxService.through_gate(machine, branch=branch) as url:
                    state, error = self._bring_in_step(task, box, url, branch)
            except Exception:
                logger.warning('sandbox: could not sync the branch of %s', machine.pk, exc_info=True)
                error = "The machine didn't answer. Try again in a moment."
        snapshot = self._shape(task, machine, state=state) if state is not None else self.snapshot(task, machine)
        return self._send(task, {**snapshot, 'error': error})

    def _bring_in_step(self, task: Any, box: 'AgentSandbox', url: str, branch: str) -> tuple['BranchState | None', str]:
        state = box.branch_state(url, branch)
        if state is None or not state.on_branch:
            return state, 'The machine is not on this work\'s branch yet.'
        if state.uncommitted:
            name, email = self._identity(task)
            box.commit_work(self._message(task), author=name, email=email)
            # GitHub was asked a moment ago: counted again here, not fetched again.
            state = box.branch_state(url, branch, fetch=False)
        if state.ahead and state.behind:
            return state, DIVERGED
        if state.behind and not box.fast_forward(branch):
            return state, 'A file on the machine is in the way of GitHub\'s commits. Ask the teammate to take them.'
        if state.ahead or not state.on_github:
            box.push(branch, remote=url)
            # A push to the gate's address leaves `origin/<branch>` where it was: fetched to count against it.
            return box.branch_state(url, branch), ''
        return box.branch_state(url, branch, fetch=False), ''

    # ── the rest ─────────────────────────────────────────────────────

    @staticmethod
    def machine(task: Any) -> Sandbox | None:
        """The ticket's or the session's sandbox that is up, busy or not: reading its tree takes nothing from the
        session using it."""
        from apps.sandboxes.services.subject import SandboxSubject

        return Sandbox.objects.filter(**SandboxSubject.of(task).owner()).up().first()

    @staticmethod
    def branch(task: Any) -> str:
        """The branch the ticket's or the session's work is on, as the teammate pushes it."""
        from apps.sprints.services.task_work.steps.session_work import SessionWork
        from services.developer.implement import branch_for

        return branch_for(SessionWork.for_subject(task))

    @staticmethod
    def _identity(task: Any) -> tuple[str, str]:
        from apps.sprints.services import TaskRunService
        from apps.sprints.services.task_work.step_context import StepContext
        from apps.sprints.utils.subject_ids import owner_of

        run = TaskRunService.latest_for(task)
        return StepContext.identity_of(owner_of(task), fallback=StepContext.teammate_name(run) if run else 'A teammate')

    @staticmethod
    def _message(task: Any) -> str:
        from apps.sprints.services.task_work.steps.session_work import SessionWork
        from apps.sprints.services.task_work.step_context import StepContext

        return StepContext.commit_message(SessionWork.for_subject(task))

    def _shape(self, task: Any, machine: Sandbox | None, *, state: 'BranchState | None') -> dict[str, Any]:
        from apps.sandboxes.services.subject import SandboxSubject

        return {
            **SandboxSubject.of(task).ids(),
            'sandbox_id': str(machine.pk) if machine is not None else None,
            'branch': self.branch(task),
            'state': state.as_dict() if state is not None else None,
            'checked_at': timezone.now().isoformat() if state is not None else None,
            'error': '',
        }

    def _send(self, task: Any, snapshot: dict[str, Any]) -> dict[str, Any]:
        from apps.realtime_v2 import RealtimeBus

        if snapshot['state'] is not None:
            # Why a sync failed is said once, to whoever is looking, and not kept.
            cache.set(self._key(task.pk), {**snapshot, 'error': ''}, KEEP_SECONDS)
        from apps.sprints.utils.subject_ids import live_of, project_of

        try:
            RealtimeBus.task_live.publish(project_of(task).pk, 'branch_sync', **live_of(task), sync=snapshot)
        except Exception:
            logger.warning('sandbox: could not send the branch of task %s', task.pk, exc_info=True)
        return snapshot

    @staticmethod
    def _key(task_id: Any) -> str:
        return f'sandbox:branch-sync:{task_id}'
