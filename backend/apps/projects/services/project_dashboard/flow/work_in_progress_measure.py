from __future__ import annotations

from apps.projects.models import Project
from apps.projects.services.project_dashboard.result.work_in_progress import WorkInProgress
from apps.sprints.models import Sprint, SprintStatus, Task
from apps.sprints.services.tasks.task_status_counts import TaskStatusCounts


class WorkInProgressMeasure:
    """Counts every active sprint: the auto-start job lets several run at once."""

    def measure(self, *, project: Project) -> WorkInProgress | None:
        active = Sprint.objects.filter(project=project, status=SprintStatus.ACTIVE)
        sprints = active.count()
        if not sprints:
            return None
        stats = TaskStatusCounts().of(Task.objects.filter(sprint__in=active))
        return WorkInProgress(
            active_sprints=sprints,
            todo=stats['todo'],
            in_progress=stats['in_progress'],
            # A walkthrough is a review that happens out loud; QA and a
            # design review are the checks after it. All are the work
            # waiting on a verdict.
            in_review=stats['in_review'] + stats['walkthrough'] + stats['qa'] + stats['design_review'],
            blocked=stats['blocked'],
        )
