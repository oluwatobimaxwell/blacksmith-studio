from __future__ import annotations

import re
from typing import Iterable

from django.db.models import Q

from apps.projects.models import Project
from apps.sprints.models import Task

__all__ = ['TaskLinkage']


class TaskLinkage:
    """How a task and a GitHub pull request find each other.

    Two paths, and both are needed:

    1. `PullRequest.task` — set when the pull request is opened for a
       task, or else read off a branch that carries the task code
       (`TXN-001-add-button`, `feat/txn-001-add-button`).
    2. `Task.github_pr_number` + project — the explicit "this task's PR
       is #N", set from the FE's link action or the reviewer's own
       inference.

    Path 1 alone misses a PR opened on an unconventional branch or
    linked by hand — which is exactly when the DoneGate started
    refusing tasks that had already been reviewed. Path 2 alone misses
    a PR the reviewer picked up without the number ever being stamped
    back onto the task row.
    """

    # The `{sprint.code}-{NNN}` shape minted by task_service.py, at the
    # start of the branch or after a prefix, in either case: a person
    # names it `TXN-001-add-button`, a teammate `feat/txn-001-add-button`.
    CODE_RE = re.compile(r'(?:^|/)([A-Za-z][A-Za-z0-9_]{1,11}-\d+)')

    @classmethod
    def resolve_by_branch(cls, branch: str, *, project: Project) -> Task | None:
        """The task in `project` whose code the branch carries, if any."""
        match = cls.CODE_RE.search(branch or '')
        if not match:
            return None
        return Task.objects.filter(
            sprint__project=project, code=match.group(1).upper(),
        ).first()

    # ── the union, written once ──────────────────────────────────────

    @staticmethod
    def match_clause(tasks: Iterable[Task], *, prefix: str = '') -> Q | None:
        """The two-path union for a whole set of tasks at once.

        `prefix` walks the relation when the rows being filtered are
        one hop from `PullRequest` — `'pull_request__'` for
        `ReviewRound`. `None` when the set is empty, which callers read
        as "nothing to fetch" rather than building a query that matches
        everything.

        Stated here rather than in each caller because a board renders
        this per row: `Task.linked_pull_request` and the serializer's
        batch loader have to agree about what "this task's PR" means,
        and two spellings of a two-path union is how they stop agreeing.
        """
        task_ids = []
        explicit = []
        for task in tasks:
            task_ids.append(task.pk)
            if task.github_pr_number:
                explicit.append((task.sprint.project_id, task.github_pr_number))
        if not task_ids:
            return None

        clause = Q(**{f'{prefix}task_id__in': task_ids})
        for project_id, pr_number in explicit:
            clause |= Q(**{
                f'{prefix}project_id': project_id,
                f'{prefix}pr_number': pr_number,
            })
        return clause

    @staticmethod
    def resolve_for_pull_request(pull_request) -> Task | None:
        """This PR's task, by either path.

        The reverse of `match_clause`, for the callers that hold one
        pull request rather than a page of tasks. `PullRequest.task`
        alone is not enough: it is only set when the branch name
        carried the task code, so a PR opened on `feature/reporting`
        and linked by hand has a null FK and is found only by number.
        """
        if pull_request.task_id:
            return pull_request.task

        if not pull_request.pr_number:
            return None
        return Task.objects.filter(
            github_pr_number=pull_request.pr_number,
            sprint__project_id=pull_request.project_id,
        ).select_related('sprint__project').first()

    @staticmethod
    def owns(task: Task, pull_request) -> bool:
        """Whether `pull_request` is this task's, by either path.

        The in-memory half of `match_clause` — a batch fetch is
        deliberately allowed to over-match (one `OR` across the whole
        page, not one query per row), so the rows come back and get
        assigned to their task here by the same rule.
        """
        if pull_request.task_id == task.pk:
            return True
        return bool(
            task.github_pr_number
            and pull_request.pr_number == task.github_pr_number
            and pull_request.project_id == task.sprint.project_id
        )
