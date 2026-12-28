"""`RunStillDue` — a queued run read again under the ticket's lock as a worker takes it: what it says instead of
starting when it is no longer due. The stage it was to start in may have been left, switched between automatic and
manual, the project taken off Flow, or the ticket handed to its owner, all while it waited behind another run. Only
the runs that wait on their stage still being as it was are held to it: a ticket's leaving actions, and actions for
either kind of stage, run whatever happens."""

from __future__ import annotations

from django.db import transaction

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models import FlowActionRun, FlowMoment, TaskStatus

__all__ = ['RunStillDue']


class RunStillDue:
    @staticmethod
    def why_not(run: FlowActionRun, action: BaseAction) -> str | None:
        """What the run says instead of starting, in a sentence, or None when it may start now."""
        from apps.sprints.flow.services.flow_entry import FlowEntry
        from apps.sprints.flow.services.flow_mode import FlowMode
        from apps.sprints.flow.services.flow_settings_service import FlowSettingsService

        if run.moment != FlowMoment.ENTERED:
            return None
        with transaction.atomic():
            FlowEntry.lock(run.task)
            if late := run.left_stage():
                return late
            task, stage = run.task, TaskStatus(run.to_status).label
            if not FlowMode.applies(task.sprint.project):
                return 'The project left Flow before this could start.'
            if action.on_automatic is not None:
                automatic = FlowSettingsService.is_automatic(task.sprint.project, run.to_status)
                if automatic != action.on_automatic:
                    now = 'automatic' if automatic else 'manual'
                    return f'{stage} was made {now} before this could start.'
                if action.on_automatic and task.blocked_at is not None:
                    return 'The ticket was handed to its owner before this could start.'
        return None
