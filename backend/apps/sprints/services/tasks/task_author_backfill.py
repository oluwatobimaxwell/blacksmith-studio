"""`TaskAuthorBackfill` — signing old agent-written tasks by their agent."""

from __future__ import annotations

from apps.sprints.models import SprintEvent, SprintEventAction, Task
from apps.sprints.utils.batch_task_ids import batch_task_ids

__all__ = ['TaskAuthorBackfill']


class TaskAuthorBackfill:
    """Tasks written before the agent was recorded read as the person's.
    The batch event that created them names the agent. Safe to run again:
    only tasks with no agent are touched."""

    BATCH_ACTIONS = (SprintEventAction.TASKS_CREATED, SprintEventAction.TASKS_DRAFTED)

    def run(self) -> int:
        authors = self._from_batches()
        fixed = 0
        for slug in set(authors.values()):
            ids = [task_id for task_id, author in authors.items() if author == slug]
            fixed += Task.objects.filter(pk__in=ids, created_by_agent_slug='').update(created_by_agent_slug=slug)
        return fixed

    def _from_batches(self) -> dict[str, str]:
        authors: dict[str, str] = {}
        events = SprintEvent.objects.filter(action__in=self.BATCH_ACTIONS).exclude(actor_agent_slug='')
        for event in events.only('payload', 'actor_agent_slug'):
            for task_id in batch_task_ids(event.payload):
                authors[task_id] = event.actor_agent_slug
        return authors
