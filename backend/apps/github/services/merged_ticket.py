"""`MergedTicket` — merging a ticket's pull request is what closes the ticket, and a chat's closes the tickets it worked.

Merged from the app, the ticket closes as part of the merge, every check on closing still standing in front of it,
and is left open again when GitHub will not merge. Merged on GitHub itself, the ticket follows: the change has shipped,
whatever was left in front of it.
"""

from __future__ import annotations

import logging
from typing import Any

from apps.github.models import PullRequest

__all__ = ['MergedTicket']

logger = logging.getLogger(__name__)


class MergedTicket:
    @staticmethod
    def close(actor: Any, subject: Any) -> None:
        """Close `subject` for its merge when it is a ticket, by every rule closing has (`TaskMutationError` when one
        refuses); a chat closes the tickets it worked. Called inside the merge's transaction, so a merge GitHub refuses
        leaves it open."""
        from apps.sprints.models import Task, TaskStatus
        from apps.sprints.services import ActorContext, TaskService
        from apps.sprints.services.chats.session_tickets import SessionTickets

        if not isinstance(subject, Task):
            SessionTickets().close_for_merge(subject, ActorContext(user=actor))
        elif subject.status != TaskStatus.DONE:
            TaskService().set_task_status(
                actor=ActorContext(user=actor), task=subject, status=TaskStatus.DONE, merging=True
            )

    @staticmethod
    def follow_github(pr: PullRequest) -> None:
        """`pr` merged on GitHub: its ticket closes, or the tickets its chat worked, the work moving on by itself
        (`TaskStageRouter.move`). Never raises: the webhook is acknowledged whatever happens here."""
        from apps.sprints.models import TaskStatus
        from apps.sprints.services.chats.session_tickets import SessionTickets
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        if pr.session_id:
            SessionTickets().close_merged(pr.session)
            return
        task = pr.task
        if task is None or task.status in (TaskStatus.DONE, TaskStatus.CANCELLED):
            return
        try:
            TaskStageRouter.move(task, TaskStatus.DONE)
        except Exception:
            logger.exception('merged ticket: could not close %s after #%s merged', task.pk, pr.pr_number)
