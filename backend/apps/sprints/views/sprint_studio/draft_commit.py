from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.sprint_studio import SprintStudioSerializer
from apps.sprints.services.sprint_studio import SprintStudio
from apps.sprints.views.sprint_studio.studio_view import StudioView

__all__ = ['DraftCommitView']


class DraftCommitView(StudioView):
    """`/api/sprint-studio/{sprint_id}/commit/`: the draft becomes the plan.
    Only somebody who manages the project may do it (403 otherwise)."""

    @extend_schema(request=None, responses={200: SprintStudioSerializer, 403: None})
    def post(self, request: Request, sprint_id: str) -> Response:
        sprint = self.sprint(request, sprint_id)
        sprint = self.attempt(lambda: SprintStudio().commit(actor=self.actor(request), sprint=sprint))
        return self.answer(sprint)
