"""`ChatAsk` — an ask a button sends to the teammate, as a message in the ticket's or the project session's chat."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Task, TaskMessage

__all__ = ['ChatAsk']


class ChatAsk:
    @staticmethod
    def say(user: Any, subject: Any, body: str) -> TaskMessage:
        """Posted as the person's own message, which starts a turn: in the ticket's chat, or the session's."""
        from apps.sprints.services.chats.project_session_service import ProjectSessionService
        from apps.sprints.services.chats.task_message_service import TaskMessageService
        from apps.sprints.services.actor import ActorContext

        if isinstance(subject, Task):
            return TaskMessageService().post(actor=ActorContext(user=user), task=subject, body=body)
        return ProjectSessionService().send(subject, author=user, body=body)
