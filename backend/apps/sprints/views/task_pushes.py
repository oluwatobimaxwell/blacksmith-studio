"""For `TaskViewSet`: a ticket's work a reply at a time: `GET /tasks/<id>/pushes/` and
`POST /tasks/<id>/pushes/<push_id>/undo/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import TaskMessageSerializer, TaskPushSerializer
from apps.sprints.views.task_decision import TaskDecisionMixin


class TaskPushesMixin(TaskDecisionMixin):
    @extend_schema(responses={200: TaskPushSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='pushes', pagination_class=None, filter_backends=[])
    def pushes(self, request: Request, pk: str | None = None) -> Response:
        """The pushes to the ticket's or the chat's branch, newest first, each with the message it answered."""
        from apps.sprints.services.tasks.task_push_service import TaskPushService

        return Response(TaskPushSerializer(TaskPushService().turns(self.get_object()), many=True).data)

    @extend_schema(request=None, responses={201: TaskMessageSerializer})
    @action(
        detail=True, methods=['post'], url_path=r'pushes/(?P<push_id>[^/.]+)/undo',
        pagination_class=None, filter_backends=[],
    )
    def undo_push(self, request: Request, pk: str | None = None, push_id: str | None = None) -> Response:
        """Ask the teammate, in the chat, to revert what one reply pushed. Through the teammate rather than straight
        on GitHub, so its working copy stays in step and the undo is a turn of its own, there to see."""
        from apps.github.services.task_pr_service import GithubNotConfigured, TaskPrService
        from clients.github import GithubClientError

        from apps.sprints.services.tasks.task_push_service import TaskPushService

        task = self._subject_to_decide(request)
        service = TaskPushService()
        push = service.get(task, push_id or '')
        if push is None:
            raise NotFound('That push is not on this branch.')
        try:
            base = '' if push.before_sha else TaskPrService().base_of(task)
        except (GithubNotConfigured, GithubClientError) as exc:
            raise ValidationError({'detail': 'GitHub could not be reached. Try again in a moment.'}) from exc
        return self._say(request, task, service.undo_note(push, base=base))
