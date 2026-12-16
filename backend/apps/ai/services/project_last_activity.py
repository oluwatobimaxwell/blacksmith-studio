"""When a person last did something on each of their projects."""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Iterable

from django.db.models import Max

if TYPE_CHECKING:
    from apps.users.models import CustomUser


class ProjectLastActivity:
    """The latest moment a person worked on each project: a message they
    sent, a task they moved, or a pull request opened on a task of
    theirs.

    "Last project" used to mean the most recently created one, so a
    project made and abandoned yesterday outranked the one somebody
    shipped from all month.
    """

    def for_user(
        self, user: 'CustomUser', project_ids: Iterable,
    ) -> dict[object, datetime]:
        ids = list(project_ids)
        if not ids:
            return {}
        latest: dict[object, datetime] = {}
        for rows in (
            self._messages(user, ids),
            self._task_moves(user, ids),
            self._pull_requests(user, ids),
        ):
            for project_id, at in rows:
                if at is not None and (
                    project_id not in latest or at > latest[project_id]
                ):
                    latest[project_id] = at
        return latest

    @staticmethod
    def _messages(user, ids):
        from apps.ai.models import Message

        return (
            Message.objects
            .filter(sender_user=user, conversation__project_id__in=ids)
            .values('conversation__project_id')
            .annotate(at=Max('created_at'))
            .values_list('conversation__project_id', 'at')
        )

    @staticmethod
    def _task_moves(user, ids):
        from apps.sprints.models import SprintEvent, SprintEventAction

        return (
            SprintEvent.objects
            .filter(
                actor_user=user,
                action=SprintEventAction.TASK_STATUS_CHANGED,
                sprint__project_id__in=ids,
            )
            .values('sprint__project_id')
            .annotate(at=Max('created_at'))
            .values_list('sprint__project_id', 'at')
        )

    @staticmethod
    def _pull_requests(user, ids):
        from apps.github.models import PullRequest

        return (
            PullRequest.objects
            .filter(task__assignee_user=user, project_id__in=ids)
            .values('project_id')
            .annotate(at=Max('opened_at'))
            .values_list('project_id', 'at')
        )
