"""`StageQueueAdmission` — whether a waiting ticket may still come in, read under the board's lock just before the
stage lets it in: it is still where the move was asked from, whoever asked is still on the project, and a move that
was forced past the checks still has them passed on the ticket as it is now."""

from __future__ import annotations

from apps.sprints.flow.services.wait_ends import WaitEnds
from apps.sprints.models import StageQueueDrop, StageQueueEntry, Task

__all__ = ['StageQueueAdmission']


class StageQueueAdmission:
    @staticmethod
    def refusal(entry: StageQueueEntry, task: Task) -> WaitEnds | None:
        """Why the wait ends without the ticket let in, or None when it may come in."""
        from apps.projects.access import ProjectAccess
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        if task.status != entry.from_status:
            return WaitEnds(StageQueueDrop.MOVED)
        project = task.sprint.project
        asker = entry.asked_by
        if asker is None or (asker.pk != project.user_id and ProjectAccess.membership_for(asker, project) is None):
            return WaitEnds(StageQueueDrop.REFUSED, 'Whoever asked for the move is no longer on the project.')
        # A forced move skipped the checks a person's move waits on: they passed when it was asked, and must still pass
        # on the latest commit, CI and test cases now.
        checks = TaskStageRouter().refusal_to_enter(task, entry.stage) if entry.forced else ''
        if checks:
            return WaitEnds(StageQueueDrop.REFUSED, checks)
        return None
