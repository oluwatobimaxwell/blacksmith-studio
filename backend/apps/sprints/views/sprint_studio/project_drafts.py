from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.access import ProjectAccess

from apps.sprints.serializers.sprint_studio import (
    SprintStudioSerializer,
    StudioDraftRowSerializer,
    StudioDraftsSerializer,
)
from apps.sprints.services.sprint_studio import SprintStudio
from apps.sprints.views.sprint_studio.studio_view import StudioView

__all__ = ['ProjectDraftsView']


class ProjectDraftsView(StudioView):
    """`/api/projects/{project_id}/sprint-studio/`: the project's drafts, and a new one."""

    @extend_schema(request=None, responses={200: StudioDraftsSerializer})
    def get(self, request: Request, project_id: str) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        return Response({'results': StudioDraftRowSerializer(SprintStudio.drafts(project), many=True).data})

    @extend_schema(request=None, responses={201: SprintStudioSerializer})
    def post(self, request: Request, project_id: str) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        sprint = self.attempt(lambda: SprintStudio().open(actor=self.actor(request), project=project))
        return self.answer(sprint, status.HTTP_201_CREATED)
