"""`StageQueueAdmission` — whether a waiting ticket may still come in, read under the board's lock just before the
stage lets it in: it is still where the move was asked from, whoever asked is still on the project, and a move that
was forced past the checks still has them passed on the ticket as it is now, and a move an approval asked for is
still what the project's settings ask."""

from __future__ import annotations

from apps.sprints.flow.services.wait_ends import WaitEnds
from apps.sprints.models import StageQueueDrop, StageQueueEntry, Task

__all__ = ['StageQueueAdmission']


class StageQueueAdmission:
    @staticmethod
    def refusal(entry: StageQueueEntry, task: Task) -> WaitEnds | None:
        """Why the wait ends without the ticket let in, or None when it may come in."""
        from apps.projects.access import ProjectAccess
        from apps.sprints.flow.lifecycle.drafts import DraftRegistry
        from apps.sprints.flow.services.flow_settings_service import FlowSettingsService
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        if task.status != entry.from_status:
            return WaitEnds(StageQueueDrop.MOVED)
        project = task.sprint.project
        asker = entry.asked_by
        if asker is None or not ProjectAccess.projects_for(asker).filter(pk=project.pk).exists():
            return WaitEnds(StageQueueDrop.REFUSED, 'Whoever asked for the move is no longer on the project.')
        if entry.approved_part:
            draft = DraftRegistry.of(entry.approved_part)
            if draft.approved_at(task) is None:
                return WaitEnds(StageQueueDrop.REFUSED, f'Its {draft.label} is no longer approved.')
            if not draft.moves_on(FlowSettingsService.of(project)):
                return WaitEnds(
                    StageQueueDrop.REFUSED, f'Moving a ticket on once its {draft.label} is approved was switched off.',
                )
        # A forced move skipped the checks a person's move waits on: they passed when it was asked, and must still pass
        # on the latest commit, CI and test cases now.
        checks = TaskStageRouter().refusal_to_enter(task, entry.stage) if entry.forced else ''
        if checks:
            return WaitEnds(StageQueueDrop.REFUSED, checks)
        return None
