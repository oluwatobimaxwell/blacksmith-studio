"""The ticket's branch as files: `GET /tasks/<id>/branch/entries/?path=` and `GET /tasks/<id>/branch/file/?path=`."""

from __future__ import annotations

from dataclasses import asdict

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.serializers.codebase_file import (
    CodebaseDirListingSerializer,
    CodebaseFileContentSerializer,
    CodebaseSearchSerializer,
)
from apps.projects.services.codebase_file_service import CodebaseReadError

PATH = OpenApiParameter('path', str, OpenApiParameter.QUERY, required=False, description='Relative to the repository root.')
QUERY = OpenApiParameter('q', str, OpenApiParameter.QUERY, required=True, description='The text searched for.')
MATCH_CASE = OpenApiParameter('match_case', bool, OpenApiParameter.QUERY, required=False, description='Only as typed.')
REGEX = OpenApiParameter('regex', bool, OpenApiParameter.QUERY, required=False, description='As a regular expression.')


class TaskBranchFilesMixin:
    """For `TaskViewSet`: the work on the ticket's branch, a folder or a file at a time, for the studio's files.
    Refusals answer 400 with a `code`, the way the project's explorer does, so one page handles both."""

    @extend_schema(parameters=[PATH], responses={200: CodebaseDirListingSerializer})
    @action(detail=True, methods=['get'], url_path='branch/entries', pagination_class=None, filter_backends=[])
    def branch_entries(self, request: Request, pk: str | None = None) -> Response:
        from apps.github.services.task_branch_files import TaskBranchFiles

        task = self.get_object()
        return self._branch_read(lambda: TaskBranchFiles().list_dir(task, request.query_params.get('path', '')), CodebaseDirListingSerializer)

    @extend_schema(parameters=[PATH], responses={200: CodebaseFileContentSerializer})
    @action(detail=True, methods=['get'], url_path='branch/file', pagination_class=None, filter_backends=[])
    def branch_file(self, request: Request, pk: str | None = None) -> Response:
        from apps.github.services.task_branch_files import TaskBranchFiles

        task = self.get_object()
        return self._branch_read(lambda: TaskBranchFiles().read_file(task, request.query_params.get('path', '')), CodebaseFileContentSerializer)

    @extend_schema(parameters=[QUERY, MATCH_CASE, REGEX], responses={200: CodebaseSearchSerializer})
    @action(detail=True, methods=['get'], url_path='branch/search', pagination_class=None, filter_backends=[])
    def branch_search(self, request: Request, pk: str | None = None) -> Response:
        """The ticket's code searched, by file: its branch, or the default branch before it has one."""
        from apps.github.services.task_branch_search import TaskBranchSearch

        task = self.get_object()
        params = request.query_params
        return self._branch_read(
            lambda: TaskBranchSearch().search(
                task,
                request.user,
                params.get('q', ''),
                match_case=params.get('match_case') in ('true', '1'),
                regex=params.get('regex') in ('true', '1'),
            ),
            CodebaseSearchSerializer,
        )

    @staticmethod
    def _branch_read(read, serializer) -> Response:
        try:
            result = read()
        except CodebaseReadError as exc:
            return Response(exc.payload, status=status.HTTP_400_BAD_REQUEST)
        return Response(serializer(asdict(result)).data)
