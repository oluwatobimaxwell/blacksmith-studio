"""Resolving a page of tasks to their pull requests in two queries.

`TaskSerializer` renders `pull_request_status` and
`latest_review_result`, and both were asking the database per row: a
twenty-task board cost forty extra queries, a hundred-task board two
hundred. The queries are individually cheap, which is why it never
announced itself — it just scaled with the size of the board, in the
one place where boards get big.

Both lookups take the same shape, so both are answered here: one query
that over-matches across the whole page, then assignment in Python by
`TaskLinkage.owns`. Over-matching is the point — `OR`-ing every task's
clause into a single filter is what turns N queries into one, and the
extra rows are cheap to discard.

`Task.linked_pull_request` and `Task.latest_review_round` route through
this with a single-task list, so the one-task and whole-page answers
come from the same code and cannot drift.
"""

from __future__ import annotations

from typing import Iterable

from apps.sprints.models import Task

from apps.github.services.task_linkage import TaskLinkage


class TaskPrLookup:
    @staticmethod
    def pull_requests_by_task(tasks: Iterable[Task]) -> dict:
        """`{task_id: PullRequest}` — the most recently opened match
        per task, so a reopened PR wins over a stale earlier one."""
        from apps.github.models import PullRequest

        tasks = list(tasks)
        clause = TaskLinkage.match_clause(tasks)
        if clause is None:
            return {}
        # Ascending, so the last write per task is the newest match.
        candidates = list(
            PullRequest.objects.filter(clause).order_by('opened_at'),
        )
        return TaskPrLookup._assign(tasks, candidates, lambda pr: pr)

    @staticmethod
    def latest_rounds_by_task(tasks: Iterable[Task]) -> dict:
        """`{task_id: ReviewRound}` — the most recently posted round on
        any PR the task owns."""
        from apps.github.models import ReviewRound

        tasks = list(tasks)
        clause = TaskLinkage.match_clause(tasks, prefix='pull_request__')
        if clause is None:
            return {}
        candidates = list(
            ReviewRound.objects
            .filter(clause)
            .select_related('pull_request')
            .order_by('posted_at'),
        )
        return TaskPrLookup._assign(
            tasks, candidates, lambda round_: round_.pull_request,
        )

    @classmethod
    def attach(cls, tasks: Iterable[Task]) -> list:
        """Resolve a page in two queries and hang the answers on each
        task, where `TaskSerializer` looks for them.

        On the instances rather than in serializer context because the
        serializer is also used nested and standalone; a task either
        carries its answer or it doesn't, and the fallback is the same
        either way.
        """
        tasks = list(tasks)
        maps = {
            'pull_requests': cls.pull_requests_by_task(tasks),
            'review_rounds': cls.latest_rounds_by_task(tasks),
        }
        for task in tasks:
            task._pr_maps = maps
        return tasks

    @staticmethod
    def _assign(tasks: list, candidates: list, pull_request_of) -> dict:
        """Hand each over-matched row to every task that owns it.

        Rows arrive oldest-first, so a later match simply overwrites an
        earlier one and each task ends up holding its newest.
        """
        out: dict = {}
        for row in candidates:
            pull_request = pull_request_of(row)
            for task in tasks:
                if TaskLinkage.owns(task, pull_request):
                    out[task.pk] = row
        return out
