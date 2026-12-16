"""`PullRequestTickets` — the tickets one pull request carries."""

from __future__ import annotations

from typing import Iterable

from apps.sprints.models import Task, TaskStatus

__all__ = ['PullRequestTickets']


class PullRequestTickets:
    """A chat's pull request carries every ticket the chat worked, so a review of it, its comment and its approval are
    each ticket's, not only the one the review went through."""

    #: A ticket the pull request no longer speaks for.
    FINISHED = (TaskStatus.DONE, TaskStatus.CANCELLED)

    @staticmethod
    def of(task: Task, *, statuses: Iterable[str] | None = None) -> list[Task]:
        """The project's tickets on `task`'s pull request, in `statuses` when given; `task` alone when it has none."""
        if not task.github_pr_number:
            tickets = [task]
        else:
            tickets = list(
                Task.objects.filter(sprint__project_id=task.sprint.project_id, github_pr_number=task.github_pr_number)
                .select_related('sprint__project').order_by('created_at'),
            )
        wanted = set(statuses) if statuses is not None else None
        return [ticket for ticket in tickets if wanted is None or ticket.status in wanted]

    @classmethod
    def open_of(cls, task: Task) -> list[Task]:
        """The tickets on `task`'s pull request not yet finished."""
        return [ticket for ticket in cls.of(task) if ticket.status not in cls.FINISHED]
