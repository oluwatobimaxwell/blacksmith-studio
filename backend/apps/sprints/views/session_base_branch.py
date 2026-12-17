"""The branch a codebase chat works from: `POST /project-sessions/<id>/base-branch/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import ProjectSessionSerializer
from apps.sprints.serializers.session_base_branch_input import SessionBaseBranchInputSerializer
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.exceptions import TaskMutationError


class SessionBaseBranchMixin:
    """For `ProjectSessionViewSet`. Chosen before the chat first pushes; refused in words after."""

    @extend_schema(request=SessionBaseBranchInputSerializer, responses={200: ProjectSessionSerializer})
    @action(detail=True, methods=['post'], url_path='base-branch', pagination_class=None, filter_backends=[])
    def base_branch(self, request: Request, pk: str | None = None) -> Response:
        body = SessionBaseBranchInputSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            session = ProjectSessionService.set_base(self.get_object(), body.validated_data['base_branch'])
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ProjectSessionSerializer(session).data)
