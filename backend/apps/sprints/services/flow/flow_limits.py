from __future__ import annotations

from apps.projects.models import Project
from apps.sprints.models import FlowSettings, TaskStatus
from apps.sprints.services.flow.flow_limit import FlowLimit
from apps.sprints.services.flow.flow_stages import FlowStages
from apps.sprints.services.flow.sandbox_capacity import SandboxCapacity


class FlowLimits:
    """Each stage's limit on a Flow project: the people who count times a number per person, Build no higher than the
    sandboxes the workspace may have, or the fixed number somebody set. Backlog, Done and Maintain have none."""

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

    def _limit(self, stage: str, people: int) -> FlowLimit:
        per_person = FlowStages.PER_PERSON[stage]
        fixed = getattr(self._settings, f'{stage}_limit', None) if self._settings else None
        if fixed is not None:
            return FlowLimit(stage=stage, limit=fixed, people=people, per_person=per_person, fixed=True)
        limit = people * per_person
        sandboxes = self._sandboxes.limit() if stage == TaskStatus.BUILD else None
        if sandboxes is not None and sandboxes < limit:
            return FlowLimit(stage=stage, limit=sandboxes, people=people, per_person=per_person, sandboxes=sandboxes)
        return FlowLimit(stage=stage, limit=limit, people=people, per_person=per_person)
