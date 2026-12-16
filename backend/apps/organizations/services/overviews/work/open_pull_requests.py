"""`OpenPullRequests` — the pull requests a set of tasks has open, and how each review stands: ready to merge, changes
asked for, in review, or a draft. The same reading the project page makes of its own sprint (`reviewState` in the team
app): change one, change both. The overview counts them per project; a member's page lists them."""

from __future__ import annotations

from collections import Counter

#: Every review state, each counted, none left out.
REVIEW_STATES = ('approved', 'changes', 'review', 'draft')


class OpenPullRequests:
    @classmethod
    def of_tasks(cls, tasks) -> list[tuple]:
        """`[(task, pull_request, state)]` for each of `tasks` with a pull request open or in draft."""
        from apps.github.models import PullRequestStatus
        from apps.github.services.task_pr_lookup import TaskPrLookup

        tasks = list(tasks)
        pull_requests = TaskPrLookup.pull_requests_by_task(tasks)
        open_tasks = [
            task for task in tasks
            if task.pk in pull_requests and pull_requests[task.pk].status in (PullRequestStatus.OPEN, PullRequestStatus.DRAFT)
        ]
        rounds = TaskPrLookup.latest_rounds_by_task(open_tasks)
        return [(task, pull_requests[task.pk], cls._state(pull_requests[task.pk].status, rounds.get(task.pk))) for task in open_tasks]

    @classmethod
    def by_project(cls, sprint_ids) -> dict:
        """`{project_id: {state: count}}`, for the projects whose running sprint is among `sprint_ids`."""
        from apps.sprints.models import Task

        counts: dict = {}
        for task, _pr, state in cls.of_tasks(Task.objects.filter(sprint_id__in=sprint_ids).select_related('sprint')):
            counts.setdefault(task.sprint.project_id, Counter())[state] += 1
        return {project_id: {state: counter[state] for state in REVIEW_STATES} for project_id, counter in counts.items()}

    @staticmethod
    def empty() -> dict:
        return {state: 0 for state in REVIEW_STATES}

    @staticmethod
    def _state(status: str, review_round) -> str:
        """Draft, else approved, else changes asked for, else in review."""
        from apps.github.models import PullRequestStatus, ReviewResult

        if status == PullRequestStatus.DRAFT:
            return 'draft'
        result = review_round.result if review_round else None
        if result == ReviewResult.APPROVED:
            return 'approved'
        if result == ReviewResult.CHANGES_REQUESTED:
            return 'changes'
        return 'review'
