"""A ticket's current chat with its teammate, as the asker sees it: `GET /tasks/<id>/chat/`, and `POST` to start one's
own."""

from __future__ import annotations

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.task_chat_state import TaskChatStateSerializer
from apps.sprints.services import ActorContext, TaskMutationError
from apps.sprints.services.chats.task_chats import TaskChats


class TaskChatMixin:
    """For `TaskViewSet`. Every member may ask whose the chat is; only its owner reads it."""

    @extend_schema(methods=['GET'], responses={200: TaskChatStateSerializer})
    @extend_schema(methods=['POST'], request=None, responses={201: TaskChatStateSerializer})
    @action(detail=True, methods=['get', 'post'], url_path='chat', pagination_class=None, filter_backends=[])
    def chat(self, request: Request, pk: str | None = None) -> Response:
        """Whose the ticket's chat is now, or, posted, a fresh chat of the assignee's own, made the current one."""
        task = self.get_object()
        if request.method == 'GET':
            return Response(TaskChatStateSerializer(self._state(task, request.user)).data)
        try:
            TaskChats().start_own(ActorContext(user=request.user), task)
        except TaskMutationError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(TaskChatStateSerializer(self._state(task, request.user)).data, status=201)

    @staticmethod
    def _state(task: Any, user: Any) -> dict[str, Any]:
        """Read once: the current chat is the newest of the ticket's chats."""
        chats = TaskChats.summaries(task)
        current = chats[-1]['chat'] if chats else None
        return {
            'chat_id': current.pk if current else None,
            'owner': current.owner if current else None,
            'mine': bool(current and current.owner_id == user.pk),
            'can_write': TaskChats.may_chat(user, task, current),
            'can_start': TaskChats.may_start(user, task, current),
            'chats': chats,
        }
