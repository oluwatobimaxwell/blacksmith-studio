"""`PlanLinks` — which task on a sprint waits for which, as the plan sets it."""

from __future__ import annotations

from apps.sprints.models import Sprint, Task, TaskDependency
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import SprintStudioError
from apps.sprints.services.sprint_studio.planned_task import PlannedTask

__all__ = ['PlanLinks']

Edge = tuple[str, str]


class PlanLinks:
    """The plan names every link on the sprint: the ones it leaves out are
    removed. An edge is `(first, then)`: `then` needs `first` done."""

    def replace(self, *, actor: ActorContext, sprint: Sprint, rows: dict[str, Task], planned: list[PlannedTask]) -> None:
        wanted = self._edges(rows, planned)
        if self.loops(wanted):
            raise SprintStudioError('Some tasks wait on each other in a circle. Remove one of those links.')
        current = {
            (str(first), str(then))
            for first, then in TaskDependency.objects.filter(task__sprint=sprint).values_list('depends_on_id', 'task_id')
        }
        for first, then in current - wanted:
            TaskDependency.objects.filter(task_id=then, depends_on_id=first).delete()
        TaskDependency.objects.bulk_create([
            TaskDependency(task_id=then, depends_on_id=first, created_by_user=actor.user)
            for first, then in wanted - current
        ])

    @staticmethod
    def _edges(rows: dict[str, Task], planned: list[PlannedTask]) -> set[Edge]:
        edges: set[Edge] = set()
        for item in planned:
            for key in item.depends_on:
                if key == item.key:
                    raise SprintStudioError('A task cannot wait on itself.')
                if key not in rows:
                    raise SprintStudioError('A task waits on one that is not in the plan.')
                edges.add((str(rows[key].pk), str(rows[item.key].pk)))
        return edges

    def replace_for(self, *, actor: ActorContext, task: Task, waits_on: list[str]) -> None:
        """What one task waits on, from tasks on its sprint; what waits on it stays as it is."""
        wanted = {str(first) for first in waits_on}
        if str(task.pk) in wanted:
            raise SprintStudioError('A task cannot wait on itself.')
        on_sprint = {str(pk) for pk in Task.objects.filter(sprint_id=task.sprint_id).values_list('pk', flat=True)}
        if wanted - on_sprint:
            raise SprintStudioError('It waits on a task that is no longer on this sprint. Reload the page and try again.')
        others = {
            (str(first), str(then))
            for first, then in TaskDependency.objects.filter(task__sprint_id=task.sprint_id)
            .exclude(task=task).values_list('depends_on_id', 'task_id')
        }
        if self.loops(others | {(first, str(task.pk)) for first in wanted}):
            raise SprintStudioError('Those tasks already wait on this one, so it cannot wait on them.')
        current = {str(first) for first in task.dependencies.values_list('depends_on_id', flat=True)}
        TaskDependency.objects.filter(task=task, depends_on_id__in=current - wanted).delete()
        TaskDependency.objects.bulk_create([
            TaskDependency(task=task, depends_on_id=first, created_by_user=actor.user) for first in wanted - current
        ])

    @staticmethod
    def loops(edges: set[Edge]) -> bool:
        """Whether the edges close a circle: peel off tasks nothing waits
        before; whatever cannot be peeled sits on a loop."""
        waits = {then: 0 for _, then in edges} | {first: 0 for first, _ in edges}
        for _, then in edges:
            waits[then] += 1
        ready = [task for task, count in waits.items() if count == 0]
        peeled = 0
        while ready:
            task = ready.pop()
            peeled += 1
            for first, then in edges:
                if first == task:
                    waits[then] -= 1
                    if waits[then] == 0:
                        ready.append(then)
        return peeled < len(waits)
