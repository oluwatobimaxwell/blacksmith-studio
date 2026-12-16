"""`RunSalvage` — what a run left unsaved in its sandbox, taken onto its branch."""

from __future__ import annotations

from django.conf import settings

from apps.sprints.models import TaskRun
from apps.sprints.services.task_work.step_context import StepContext

__all__ = ['RunSalvage']


class RunSalvage:
    """For a run that never reached the save it makes on its way out: its worker died, or its session would not
    end. What its agent wrote is pushed to the branch and its sandbox's leases closed, the container kept."""

    #: What a run is loaded with, to be salvaged.
    RELATED = ('task__sprint__project', 'session__project')

    @staticmethod
    def save(run: TaskRun) -> None:
        if not settings.AGENT_SANDBOXES_ENABLED:
            return
        from apps.sandboxes.services import SandboxService
        from services.developer.implement import branch_for

        work = StepContext.work(run)
        name, email = StepContext.identity_of(StepContext.owner(run), fallback=StepContext.teammate_name(run))
        SandboxService().salvage(
            StepContext.subject(run), branch=branch_for(work),
            message=StepContext.commit_message(work), author=name, email=email,
        )
