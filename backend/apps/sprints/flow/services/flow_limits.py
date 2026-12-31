from __future__ import annotations

from apps.projects.models import Project
from apps.sprints.models import FlowSettings, Task, TaskStatus
from apps.sprints.flow.services.flow_limit import FlowLimit
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.flow.services.sandbox_capacity import SandboxCapacity


class FlowLimits:
    """Each stage's limit on a Flow project: the people who count times a number per person, or the fixed number
    somebody set, and Build never above the sandboxes the workspace may have. Backlog, Done and Maintain have none."""

    def __init__(self, project: Project, *, sandboxes: SandboxCapacity | None = None) -> None:
        self._project = project
        self._sandboxes = sandboxes or SandboxCapacity()
        self._settings = FlowSettings.objects.filter(project=project).first()

    def people(self) -> int:
        """Who counts: the project's workers, less anyone switched out of the limits. Never below one."""
        # Lazy: the projects services load the GitHub ones, which load these.
        from apps.projects.services.project_workers import ProjectWorkers

        return max(1, ProjectWorkers.memberships(self._project).filter(counts_in_limits=True).count())

    def all(self) -> dict[str, FlowLimit]:
        people = self.people()
        return {stage: self._limit(stage, people) for stage in FlowStages.PER_PERSON}

    def of(self, stage: str) -> FlowLimit | None:
        if stage not in FlowStages.PER_PERSON:
            return None
        return self._limit(stage, self.people())

    def is_full(self, stage: str) -> bool:
        """Whether `stage` on the project's board holds its limit already, read with no lock: only urgent work and
        work sent back get in. A stage with no limit never is."""
        limit = self.of(stage)
        if limit is None:
            return False
        holding = Task.objects.filter(sprint__project=self._project, sprint__is_backlog=True, status=stage)
        return holding.count() >= limit.limit

    def _limit(self, stage: str, people: int) -> FlowLimit:
        """The fixed number or the team's, and Build never above the sandboxes, whichever set the number."""
        per_person = FlowStages.PER_PERSON[stage]
        fixed = getattr(self._settings, f'{stage}_limit', None) if self._settings else None
        wanted = fixed if fixed is not None else people * per_person
        sandboxes = self._sandboxes.limit() if stage == TaskStatus.BUILD else None
        capped = sandboxes is not None and sandboxes < wanted
        return FlowLimit(
            stage=stage,
            limit=sandboxes if capped else wanted,
            people=people,
            per_person=per_person,
            wanted=wanted,
            sandboxes=sandboxes if capped else None,
            fixed=fixed is not None,
        )
