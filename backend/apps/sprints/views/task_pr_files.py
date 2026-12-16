"""A ticket's or a chat's change, file by file, and the review rounds on its pull request:
`GET …/<id>/pr/files/` and `GET …/<id>/reviews/`."""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import TaskPrFileSerializer, TaskReviewRoundSerializer
from apps.sprints.views.github_read import github_read

__all__ = ['TaskPrFilesMixin']


class TaskPrFilesMixin:
    """For `TaskViewSet` and `ProjectSessionViewSet`."""

    @extend_schema(responses={200: TaskReviewRoundSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='reviews', url_name='reviews', pagination_class=None, filter_backends=[])
    def reviews(self, request: Request, pk: str | None = None) -> Response:
        """Every review pass on the pull request, newest first: read from the rounds kept rather than from GitHub, so a
        round survives a force-push that would take the comments with it. None before a pull request."""
        pull_request = self.get_object().linked_pull_request()
        if pull_request is None:
            return Response([])
        rounds = pull_request.review_rounds.order_by('-posted_at')
        return Response(TaskReviewRoundSerializer(rounds, many=True).data)

    @extend_schema(
        parameters=[OpenApiParameter('push', str, OpenApiParameter.QUERY, required=False,
                                     description='One push: only what it changed.'),
                    OpenApiParameter('machine', bool, OpenApiParameter.QUERY, required=False,
                                     description='The sandbox\'s change while one is running, uncommitted work '
                                                 'included, rather than what is pushed.')],
        responses={200: TaskPrFileSerializer(many=True)},
    )
    @action(detail=True, methods=['get'], url_path='pr/files', url_name='pr-files', pagination_class=None, filter_backends=[])
    def pr_files(self, request: Request, pk: str | None = None) -> Response:
        """The change with its diffs, read live: the pull request's, or the branch's against the default branch before
        one. With `push`, only what that one reply's push changed; with `machine`, the sandbox's while one runs."""
        from apps.github.services.task_pr_service import TaskPrService
        from apps.sandboxes.services import SandboxCode

        from apps.sprints.services.tasks.task_push_service import TaskPushService

        subject = self.get_object()
        push_id = request.query_params.get('push')
        push = TaskPushService().get(subject, push_id) if push_id else None
        if push_id and push is None:
            return Response({'detail': 'That push is not on this branch.', 'code': 'not_found'}, status=404)

        def read() -> list:
            on_machine = not push and request.query_params.get('machine') in ('true', '1')
            files = SandboxCode().changes(subject) if on_machine else None
            if files is None:
                files = TaskPrService().get_push_files(subject, push) if push else TaskPrService().get_pr_files(subject)
            return files

        return github_read(read, lambda files: TaskPrFileSerializer(files, many=True).data)
