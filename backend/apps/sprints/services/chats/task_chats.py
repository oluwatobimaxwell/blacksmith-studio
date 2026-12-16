"""`TaskChats` — a ticket's chats with its teammate, one per person who started one."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from apps.sprints.models import TaskChat

if TYPE_CHECKING:
    from apps.sprints.models import Task
    from apps.sprints.services.actor import ActorContext

__all__ = ['TaskChats']

logger = logging.getLogger(__name__)


class TaskChats:
    """A chat is started by the first message sent on a ticket, or by its assignee asking for one of their own once
    the ticket's chat is someone else's. The newest is the ticket's current chat: its turns and messages go through it.
    An older one stays, private to whoever started it."""

    @staticmethod
    def current(task: 'Task') -> TaskChat | None:
        return TaskChat.objects.filter(task=task).select_related('owner').order_by('-created_at').first()

    @classmethod
    def current_or_started(cls, task: 'Task', owner: Any = None) -> TaskChat:
        """The ticket's current chat, started for `owner`, or else its assignee, when it has none yet."""
        return cls.current(task) or cls.start(task, owner if owner is not None else task.assignee_user)

    @classmethod
    def start(cls, task: 'Task', owner: Any) -> TaskChat:
        """A chat for `owner`, made the ticket's current one, and everyone on the project told who is on it now."""
        from django.db import transaction

        chat = TaskChat(task=task, owner=owner)
        chat.session_key = f'chat:{chat.pk}'
        chat.save()
        transaction.on_commit(lambda: cls.announce(task))
        return chat

    @staticmethod
    def announce(task: 'Task') -> None:
        """Tell everyone on the project who is on the ticket now: a chat started, or one's teammate started or
        stopped working. Best-effort: the row is the record."""
        from apps.realtime_v2 import RealtimeBus

        try:
            RealtimeBus.task_live.publish(task.sprint.project_id, 'chats', task_id=str(task.pk))
        except Exception:
            logger.warning('chats: could not announce a chat on %s', task.pk, exc_info=True)

    @staticmethod
    def summaries(task: 'Task') -> list[dict[str, Any]]:
        """Every chat on the ticket, oldest first, as anyone on the project may see it: who started it, when, when
        it last moved, whether its teammate is working now, and whether it is the current one. Never what was said."""
        from django.db.models import Exists, OuterRef

        from apps.sprints.models import LIVE_RUN_STATES, TaskMessage, TaskRun

        # A subquery each, so a long chat is not read once per message and turn joined together.
        chats = list(
            TaskChat.objects.filter(task=task).select_related('owner')
            .annotate(
                last_message=TaskChats._newest(TaskMessage.objects, 'created_at'),
                last_run=TaskChats._newest(TaskRun.objects, 'updated_at'),
                is_working=Exists(TaskRun.objects.filter(chat=OuterRef('pk'), state__in=LIVE_RUN_STATES)),
            )
            .order_by('created_at'),
        )
        current = chats[-1].pk if chats else None
        return [
            {
                'chat': chat,
                'id': chat.pk,
                'owner': chat.owner,
                'started_at': chat.created_at,
                'last_active_at': max(filter(None, (chat.last_message, chat.last_run)), default=chat.created_at),
                'is_working': chat.is_working,
                'is_current': chat.pk == current,
            }
            for chat in chats
        ]

    @staticmethod
    def _newest(rows: Any, field: str) -> Any:
        """The newest `field` of the rows in the chat being annotated."""
        from django.db.models import OuterRef, Subquery

        return Subquery(rows.filter(chat=OuterRef('pk')).order_by(f'-{field}').values(field)[:1])

    @staticmethod
    def may_chat(user: Any, task: 'Task', current: TaskChat | None) -> bool:
        """Whether `user` reads and writes the ticket's chat, its `current` one: theirs, or none yet and they are its
        assignee, whose first message starts it."""
        if current is None:
            return task.assignee_user_id == user.pk
        return current.owner_id == user.pk

    @staticmethod
    def may_start(user: Any, task: 'Task', current: TaskChat | None) -> bool:
        """Whether `user` may start a chat of their own beside the `current` one: the ticket's assignee, once its
        chat is someone else's."""
        return task.assignee_user_id == user.pk and current is not None and current.owner_id != user.pk

    def start_own(self, actor: 'ActorContext', task: 'Task') -> TaskChat:
        """The assignee's own chat, fresh, made the ticket's current one. A turn of the chat before it is ended first,
        what it changed pushed: one turn runs on a ticket at a time."""
        from apps.sprints.services.exceptions import TaskMutationError
        from apps.sprints.services.runs.task_run_service import TaskRunService

        if not self.may_start(actor.user, task, self.current(task)):
            raise TaskMutationError("Only the ticket's assignee can start a chat of their own, once its chat is someone else's.")
        runs = TaskRunService()
        if runs.live_run_for(task) is not None:
            runs.stop(actor=actor, task=task)
        return self.start(task, actor.user)
