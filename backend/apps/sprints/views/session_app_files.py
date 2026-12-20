"""A Studio app the chat works on, as its latest save has it, for the chat's Code tab:
`GET /project-sessions/<id>/apps/<app_id>/entries/?path=` and `GET /project-sessions/<id>/apps/<app_id>/file/?path=`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.serializers.codebase_file import CodebaseDirListingSerializer, CodebaseFileContentSerializer
from apps.sprints.views.task_branch_files import PATH

APP_PATH = r'apps/(?P<app_id>[0-9a-f-]{36})'


class SessionAppFilesMixin:
    """For `ProjectSessionViewSet`, beside `TaskBranchFilesMixin`, whose answer to a read it gives. An app the chat does not work on is a 404; one whose code the person may no longer
    change, a 403. Refusals of a path answer 400 with a `code`, as the branch's do."""

    @extend_schema(parameters=[PATH], responses={200: CodebaseDirListingSerializer})
    @action(detail=True, methods=['get'], url_path=f'{APP_PATH}/entries', pagination_class=None, filter_backends=[])
    def app_entries(self, request: Request, pk: str | None = None, app_id: str = '') -> Response:
        files = self._app_files(request, app_id)
        return self._branch_read(
            lambda: files.entries(request.query_params.get('path', '')), CodebaseDirListingSerializer
        )

    @extend_schema(parameters=[PATH], responses={200: CodebaseFileContentSerializer})
    @action(detail=True, methods=['get'], url_path=f'{APP_PATH}/file', pagination_class=None, filter_backends=[])
    def app_file(self, request: Request, pk: str | None = None, app_id: str = '') -> Response:
        files = self._app_files(request, app_id)
        return self._branch_read(
            lambda: files.file(request.query_params.get('path', '')), CodebaseFileContentSerializer
        )

    def _app_files(self, request: Request, app_id: str):
        from apps.studio_apps.sources.app_source_access import AppSourceAccess
        from apps.studio_apps.sources.app_source_files import AppSourceFiles

        app = self.get_object().apps.select_related('publisher').filter(pk=app_id).first()
        if app is None:
            raise NotFound
        refusal = AppSourceAccess.refusal(request.user, app)
        if refusal:
            raise PermissionDenied(refusal)
        return AppSourceFiles(app)
