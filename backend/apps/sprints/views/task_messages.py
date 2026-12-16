"""The studio's chat with a ticket's teammate: `GET`/`POST /tasks/<id>/messages/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import PostTaskMessageInputSerializer, TaskMessageSerializer
from apps.sprints.services import ActorContext, TaskMessageService, TaskMutationError
from apps.sprints.services.chats.chat_privacy import ChatPrivacy
from apps.sprints.services.chats.task_chats import TaskChats


class TaskMessagesMixin:
    """For `TaskViewSet`: the developer's messages to the teammate on a ticket."""

    @extend_schema(methods=['GET'], responses={200: TaskMessageSerializer(many=True)})
    @extend_schema(
        methods=['POST'], request=PostTaskMessageInputSerializer, responses={201: TaskMessageSerializer},
    )
    @action(detail=True, methods=['get', 'post'], url_path='messages', pagination_class=None)
    def messages(self, request: Request, pk: str | None = None) -> Response:
        """The messages in the ticket's current chat, oldest first, or a new one, which reaches the running turn or
        starts the next. The chat is whoever started it's alone, to read and to write; the first message on a ticket,
        its assignee's, starts it."""
        task = self.get_object()
        chat = TaskChats.current(task)
        if not TaskChats.may_chat(request.user, task, chat):
            raise PermissionDenied(ChatPrivacy.REFUSAL)
        if chat is None and request.method == 'GET':
            return Response([])
        service = TaskMessageService()
        if request.method == 'GET':
            return Response(TaskMessageSerializer(service.for_chat(chat), many=True, context={'request': request}).data)

        data = PostTaskMessageInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            message = service.post(
                actor=ActorContext(user=request.user), task=task, chat=chat, **data.validated_data,
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(TaskMessageSerializer(message, context={'request': request}).data, status=201)
