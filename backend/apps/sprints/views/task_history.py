"""A ticket's chat read a page at a time: `GET /tasks/<id>/history/?turns=&upto=`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.models import TaskMessage
from apps.sprints.serializers import ChatHistoryQuerySerializer, ChatHistorySerializer, TaskMessageSerializer
from apps.sprints.services.chats.chat_history_window import ChatHistoryWindow
from apps.sprints.services.chats.chat_privacy import ChatPrivacy
from apps.sprints.services.chats.task_chats import TaskChats
from apps.sprints.services.chats.task_message_service import TaskMessageService


class TaskHistoryMixin:
    """For `TaskViewSet`: the ticket's turns and its current chat's messages, the newest first a page at a time."""

    @extend_schema(parameters=[ChatHistoryQuerySerializer], responses={200: ChatHistorySerializer})
    @action(detail=True, methods=['get'], url_path='history', pagination_class=None)
    def history(self, request: Request, pk: str | None = None) -> Response:
        """The ticket's newest turns up to `upto`, across its chats, so the latest turn is always on the first page,
        and what was said among them in its current chat: whole for that chat's owner, and only where each turn stands
        for anyone else on the project, who reads none of its messages. `start` is where the next older page reads
        back from."""
        task = self.get_object()
        query = ChatHistoryQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        chat = TaskChats.current(task)
        mine = chat is not None and TaskChats.may_chat(request.user, task, chat)
        messages = TaskMessageService.for_chat(chat) if mine else TaskMessage.objects.none()
        runs = task.runs.select_related('kept_trail', 'chat').defer('kept_trail__outputs', 'kept_trail__files')
        page = ChatHistoryWindow(**query.validated_data).page(runs, messages)
        return Response({
            'runs': ChatPrivacy.runs_for(request.user, page.runs),
            'messages': TaskMessageSerializer(page.messages, many=True, context={'request': request}).data,
            'start': page.start,
        })
