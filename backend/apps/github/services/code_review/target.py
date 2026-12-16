"""`ReviewTarget` — the task behind a pull request.

The reviewer is keyed on the task, not the pull request, because the
review is an acceptance review: it judges the change against the
ticket it was meant to deliver, and without the ticket it is only a
style pass. Everything that can ask for a review therefore has to
arrive at a task first.

Two ways in, because callers hold different things. The endpoint and
the webhook know a project and a number; the board and the agent tool
know a task. Both land here so "which task owns this pull request" has
one answer.

`None` is a real result, not a failure. A pull request opened outside
the sprint flow belongs to nobody, and there is no ticket to judge it
against.
"""

from __future__ import annotations

import logging

from apps.sprints.models import Task

__all__ = ['ReviewTarget']

logger = logging.getLogger(__name__)


class ReviewTarget:
    @staticmethod
    def for_task(
        task_id: object, *, project_id: object = None,
    ) -> Task | None:
        """The task, with its project preloaded, if it has a pull
        request to review.

        `project_id` scopes the lookup the way `for_pull_request`
        always is. Optional because the worker already holds a task id
        it was handed, but anything resolving one from user input
        should pass it rather than check tenancy afterwards.
        """
        scope = {} if project_id is None else {
            'sprint__project_id': project_id,
        }
        task = (
            Task.objects
            .select_related('sprint__project')
            .filter(pk=task_id, github_pr_number__isnull=False, **scope)
            .first()
        )
        if task is None:
            logger.info(
                'review target: no task %s with a pull request', task_id,
            )
        return task

    @staticmethod
    def for_pull_request(project_id: object, pr_number: int) -> Task | None:
        """The task that owns this pull request on this project."""
        task = (
            Task.objects
            .select_related('sprint__project')
            .filter(
                sprint__project_id=project_id,
                github_pr_number=int(pr_number),
            )
            .first()
        )
        if task is None:
            logger.info(
                'review target: PR #%s on project %s belongs to no task',
                pr_number, project_id,
            )
        return task
