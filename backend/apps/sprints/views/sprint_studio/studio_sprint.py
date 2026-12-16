from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.sprint_studio import SprintStudioSerializer, StudioPlanSerializer
from apps.sprints.services.sprint_studio import SprintPlan, SprintStudio
from apps.sprints.views.sprint_studio.studio_view import StudioView

__all__ = ['StudioSprintView']


class StudioSprintView(StudioView):
    """`/api/sprint-studio/{sprint_id}/`: read a sprint, save it whole from
    the plan, or discard it while it is still a draft."""

    @extend_schema(request=None, responses={200: SprintStudioSerializer})
    def get(self, request: Request, sprint_id: str) -> Response:
        return self.answer(self.sprint(request, sprint_id))

    @extend_schema(request=StudioPlanSerializer, responses={200: SprintStudioSerializer})
    def put(self, request: Request, sprint_id: str) -> Response:
        sprint = self.sprint(request, sprint_id)
        plan = StudioPlanSerializer(data=request.data)
        plan.is_valid(raise_exception=True)
        sprint = self.attempt(lambda: SprintPlan().save(actor=self.actor(request), sprint=sprint, **plan.plan()))
        return self.answer(sprint)

    @extend_schema(request=None, responses={204: None})
    def delete(self, request: Request, sprint_id: str) -> Response:
        sprint = self.sprint(request, sprint_id)
        self.attempt(lambda: SprintStudio().discard(actor=self.actor(request), sprint=sprint))
        return Response(status=status.HTTP_204_NO_CONTENT)
