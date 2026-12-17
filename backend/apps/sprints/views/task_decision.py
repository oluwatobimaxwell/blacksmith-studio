"""For `TaskViewSet` and `ProjectSessionViewSet`: the ticket or the chat, when the caller may decide about its work,
and an ask sent to its teammate."""

from __future__ import annotations

from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.services.tasks.task_ownership import TaskOwnership


class TaskDecisionMixin:
    def _subject_to_decide(self, request: Request):
        """The ticket or the project session in the URL, refused unless the caller is its owner or manages its
        project."""
        subject = self.get_object()
        TaskOwnership.require(request.user, subject)
        return subject

    @staticmethod
    def _say(request: Request, subject, body: str) -> Response:
        """The ask, as a message in the ticket's or the session's chat, which starts a turn."""
        from apps.sprints.serializers import TaskMessageSerializer
        from apps.sprints.services import TaskMutationError
        from apps.sprints.services.chats.chat_ask import ChatAsk

        try:
            message = ChatAsk.say(request.user, subject, body)
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(TaskMessageSerializer(message).data, status=201)
