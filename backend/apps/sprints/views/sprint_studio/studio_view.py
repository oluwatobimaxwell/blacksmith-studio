"""`StudioView` — what every sprint plan endpoint shares."""

from __future__ import annotations

from typing import Any, Callable

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.sprints.models import Sprint
from apps.sprints.serializers.sprint_studio import SprintStudioSerializer
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import SprintStudioError, SprintTransitionError, TaskMutationError

__all__ = ['StudioView']


class StudioView(APIView):
    """A sprint is reached through its project: anybody who is not a member
    gets the same 404 as for a sprint that does not exist."""

    permission_classes = [IsAuthenticated]
    #: The sprints it reaches: never the backlog, which is no plan; a view about tasks may widen it.
    sprints = Sprint.objects

    @staticmethod
    def actor(request: Request) -> ActorContext:
        return ActorContext(user=request.user)

    def sprint(self, request: Request, sprint_id: Any) -> Sprint:
        return get_object_or_404(
            self.sprints.filter(ProjectAccess.member_q(request.user)).select_related('project'),
            pk=sprint_id,
        )

    @staticmethod
    def attempt(change: Callable[[], Any]) -> Any:
        """Its refusals are sentences for the team, sent as they are."""
        try:
            return change()
        except (SprintStudioError, SprintTransitionError, TaskMutationError) as exc:
            raise ValidationError({'detail': str(exc)}) from exc

    @staticmethod
    def answer(sprint: Sprint, code: int = status.HTTP_200_OK) -> Response:
        return Response(SprintStudioSerializer(sprint).data, status=code)
