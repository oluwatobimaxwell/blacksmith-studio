"""`ActiveRuns` — the turns running on a project right now."""

from __future__ import annotations

import logging
from typing import Any

from django.utils import timezone

from apps.sprints.models import LIVE_RUN_STATES, TaskRun

__all__ = ['ActiveRuns']

logger = logging.getLogger(__name__)


class ActiveRuns:
    """One builder for the endpoint and the socket. The whole set is sent
    after every change to a run or its sandbox, so a tab that shows the
    newest one it has is right whatever it missed."""

    def snapshot(self, project_id: Any) -> dict[str, Any]:
        """Every live run on the project, oldest first: the bar leads with
        the one a reader has most likely been waiting on."""
        runs = list(
            TaskRun.objects
            .filter(state__in=LIVE_RUN_STATES, task__sprint__project_id=project_id)
            .select_related('task', 'task__sprint', 'task__assignee_user')
            .order_by('created_at'),
        )
        boxes = self._sandbox_states_for(runs)
        return {
            'project_id': str(project_id),
            # When this was true, so a tab holding the page's copy and the
            # socket's can tell which is newer.
            'at': timezone.now().isoformat(),
            'runs': [self._entry(run, boxes) for run in runs],
        }

    def publish(self, project_id: Any) -> None:
        """Send the set as it now is. Never raises: the rows are the record."""
        from apps.realtime_v2 import RealtimeBus

        try:
            RealtimeBus.task_live.publish(project_id, 'working', **self.snapshot(project_id))
        except Exception:
            logger.warning('flow: could not send who is working on %s', project_id, exc_info=True)

    @classmethod
    def _entry(cls, run: TaskRun, boxes: dict) -> dict[str, Any]:
        task = run.task
        return {
            'run_id': str(run.pk),
            'task_id': str(task.pk),
            'sprint_id': str(task.sprint_id),
            # Sent rather than resolved client-side: the drawer lists runs
            # across sprints, and a request per row to print a title is waste.
            'task_code': task.code or '',
            'task_title': task.title or '',
            # The slug: the client holds the project's agents already.
            'agent_slug': run.agent_slug or '',
            'kind': run.kind,
            'state': run.state,
            'owner_id': task.assignee_user_id,
            'owner_name': task.assignee_user.first_name if task.assignee_user_id else '',
            # A run reads `running` while its container starts; this is
            # what tells "starting up" from "writing".
            'sandbox_state': boxes.get(task.pk, ''),
            'conversation_id': str(run.conversation_id) if run.conversation_id else None,
            # A queued run counts from when it was asked for.
            'since': cls._since(run),
        }

    @staticmethod
    def _since(run: TaskRun) -> float | None:
        moment = run.started_at or run.created_at
        return moment.timestamp() if moment else None

    @staticmethod
    def _sandbox_states_for(runs: list[TaskRun]) -> dict:
        """The live sandbox per ticket, in one query: a sandbox belongs to
        the ticket, shared by its turns."""
        if not runs:
            return {}
        from apps.sandboxes.enums import LIVE_SANDBOX_STATES
        from apps.sandboxes.models import Sandbox

        rows = (
            Sandbox.objects
            .filter(task_id__in={run.task_id for run in runs}, state__in=LIVE_SANDBOX_STATES)
            .order_by('task_id', '-created_at')
            .values_list('task_id', 'state')
        )
        # Newest per ticket first, so a ticket on its second container
        # reports that one rather than a row the reconciler has not reached.
        out: dict = {}
        for task_id, state in rows:
            out.setdefault(task_id, state)
        return out
