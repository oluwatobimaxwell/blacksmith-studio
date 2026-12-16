"""`BriefingFacts` — what the EM is told about a project before writing its briefing."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import timedelta
from typing import TYPE_CHECKING, Any

from django.utils import timezone

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['BlockedTask', 'BriefingFacts', 'BriefingFactsCollector', 'SprintFacts']

#: How far back "shipped this week" reaches.
WEEK = timedelta(days=7)


@dataclass(frozen=True)
class BlockedTask:
    code: str
    title: str
    days_blocked: int


@dataclass(frozen=True)
class SprintFacts:
    code: str
    name: str
    goal: str
    day: int
    days_total: int
    done: int
    in_scope: int
    in_review: int
    #: Tasks done less an even pace's share by today: above zero is ahead.
    ahead_by: float


@dataclass(frozen=True)
class BriefingFacts:
    project_name: str
    shipped_this_week: int
    sprint: SprintFacts | None = None
    blocked: list[BlockedTask] = field(default_factory=list)
    #: Codes of tasks whose pull request was approved and waits on someone to merge it.
    approved_waiting: list[str] = field(default_factory=list)
    #: Environments whose newest deploy failed, by label.
    failed_environments: list[str] = field(default_factory=list)
    next_sprint: str = ''

    @property
    def is_quiet(self) -> bool:
        """Nothing running and nothing waiting: there is no week to brief on."""
        return self.sprint is None and not self.shipped_this_week and not self.failed_environments

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


class BriefingFactsCollector:
    """Reads the project as it is now: the running sprint and its pace, what is blocked and for how long, what waits
    to be merged, which environment failed to deploy, and the sprint being planned next."""

    def collect(self, project: 'Project') -> BriefingFacts:
        from apps.sprints.models import SprintStatus, Task, TaskStatus

        now = timezone.now()
        active = project.sprints.filter(status=SprintStatus.ACTIVE).order_by('start_date').first()
        planned = project.sprints.filter(status=SprintStatus.PLANNED).order_by('start_date').first()
        shipped = Task.objects.filter(
            sprint__project=project, status=TaskStatus.DONE, completed_at__gte=now - WEEK,
        ).count()
        sprint, blocked, approved = None, [], []
        if active is not None:
            tasks = list(active.tasks.exclude(status__in=[TaskStatus.CANCELLED, TaskStatus.DRAFT]))
            sprint = self._sprint(active, tasks, now)
            blocked = [
                BlockedTask(code=task.code, title=task.title, days_blocked=max(0, (now - task.updated_at).days))
                for task in tasks if task.status == TaskStatus.BLOCKED
            ]
            approved = [task.code for task in tasks if task.status == TaskStatus.IN_REVIEW and self._approved(task)]
        return BriefingFacts(
            project_name=project.name,
            shipped_this_week=shipped,
            sprint=sprint,
            blocked=blocked,
            approved_waiting=approved,
            failed_environments=self._failed_environments(project),
            next_sprint=planned.name if planned else '',
        )

    @staticmethod
    def _sprint(active, tasks: list, now) -> SprintFacts:
        from apps.sprints.models import TaskStatus

        total = max(1, (active.end_date - active.start_date).days + 1)
        day = min(total, max(1, (now.date() - active.start_date).days + 1))
        done = sum(1 for task in tasks if task.status == TaskStatus.DONE)
        ideal = len(tasks) * (day - 1) / (total - 1) if total > 1 else len(tasks)
        return SprintFacts(
            code=active.code,
            name=active.name,
            goal=active.goal,
            day=day,
            days_total=total,
            done=done,
            in_scope=len(tasks),
            in_review=sum(1 for task in tasks if task.status == TaskStatus.IN_REVIEW),
            ahead_by=round(done - ideal, 1),
        )

    @staticmethod
    def _approved(task) -> bool:
        latest = task.latest_review_round()
        return latest is not None and latest.result == 'approved'

    @staticmethod
    def _failed_environments(project: 'Project') -> list[str]:
        from apps.deployments.enums import DeploymentState

        failed = []
        for environment in project.environments.all():
            latest = environment.deployments.order_by('-created_at').first()
            if latest is not None and latest.state == DeploymentState.FAILED:
                failed.append(environment.label)
        return failed
