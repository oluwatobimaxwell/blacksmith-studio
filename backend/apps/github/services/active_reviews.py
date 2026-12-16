"""`ActiveReviews` — what is being reviewed on a project, as the client reads it."""

from __future__ import annotations

import logging
from typing import Any

from django.utils import timezone

from services.developer.review.delivery import ReviewPresence, ReviewTrail

__all__ = ['ActiveReviews']

logger = logging.getLogger(__name__)


class ActiveReviews:
    """One builder for the endpoint and the socket, so a tab that loaded
    the page and a tab that was told about a change read the same shape.

    The whole set is sent on every change rather than a delta: a client
    that shows the newest one it has is never left holding a banner for
    a review that ended while it was not listening.
    """

    def snapshot(self, project_id: Any) -> dict[str, Any]:
        states = ReviewPresence().for_project(project_id)
        links = self._task_links_for(project_id, list(states))
        trails = ReviewTrail().for_keys(list(states))
        return {
            'project_id': str(project_id),
            # When this was true, so a client holding the page's copy and
            # the socket's can tell which is newer.
            'at': timezone.now().isoformat(),
            'reviews': [
                {
                    'pr_number': pr,
                    **links.get(pr, self._UNLINKED),
                    # A project has one checkout and one pass at a time in
                    # it, so a second review is accepted work that has not
                    # started: worth saying.
                    'state': entry.state,
                    # When it entered that state; None on an entry written
                    # before the clock existed.
                    'since': entry.since or None,
                    # What the read has done so far, oldest first, numbered
                    # so the steps arriving on the socket merge against it.
                    'steps': [step.as_dict() for step in trails.get(pr, ())],
                }
                for pr, entry in states.items()
            ],
        }

    def cancel(self, project_id: Any, pr_number: int) -> bool:
        """Ask the pass on this pull request to stop, and tell every open
        tab. False when there was nothing running to stop."""
        cancelled = ReviewPresence().request_cancel(project_id, pr_number)
        if cancelled:
            self.publish(project_id)
        return cancelled

    def publish(self, project_id: Any) -> None:
        """Send the project's reviews as they are now. Never raises: the
        presence set is the record, and a review must not fail over a
        message nobody may be listening for."""
        from apps.realtime_v2 import RealtimeBus

        try:
            RealtimeBus.code_review.publish(project_id, 'reviews', **self.snapshot(project_id))
        except Exception:
            logger.warning('review: could not send the reviews of %s', project_id, exc_info=True)

    #: A pull request no ticket on the project owns, such as one a person
    #: opened by hand.
    _UNLINKED: dict[str, Any] = {'task_id': None, 'sprint_id': None, 'task_code': ''}

    @staticmethod
    def _task_links_for(project_id: Any, pr_numbers: list[int]) -> dict[int, dict[str, Any]]:
        """`pr_number -> its ticket`, in one query, so the client can name
        and link to the ticket without a second round trip."""
        from apps.sprints.models import Task

        if not pr_numbers:
            return {}
        rows = Task.objects.filter(
            sprint__project_id=project_id, github_pr_number__in=pr_numbers,
        ).values_list('github_pr_number', 'id', 'sprint_id', 'code')
        return {
            pr: {'task_id': str(task_id), 'sprint_id': str(sprint_id), 'task_code': code or ''}
            for pr, task_id, sprint_id, code in rows
        }
