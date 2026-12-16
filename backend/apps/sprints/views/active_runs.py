"""Which teammates are writing a ticket right now.

`GET /api/tasks/projects/{project_id}/active-runs`

The sibling of `active-reviews`, and a plainer one. A review's state
lives in Redis because there is no row for a pass that has not
produced a `ReviewRound` yet; a run has had a row since the moment
somebody pressed the button. `TaskRun` is already the thing the studio
watches, already carries the state, the teammate and the thread, and
already outlives the worker that is executing it. So this is a query,
not a registry.

Each entry carries the sandbox's state as well. A run is `running`
from the moment the worker picks it up, which includes the half minute
its container spends starting — and "starting up" and "writing your
ticket" are different enough that a reader can act on the difference.

The same snapshot is sent on the project's v2 channel whenever a run or
its sandbox changes; this is what a freshly-opened tab starts from.

Behind `ProjectAccess`, same boundary as every other project-scoped
read: anyone who can see the project can see what is being written in
it.
"""

from __future__ import annotations

import logging

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess

from apps.sprints.services.live import ActiveRuns

logger = logging.getLogger(__name__)

__all__ = ['ActiveRunsView']


class ActiveRunsView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={200: None, 404: None})
    def get(self, request: Request, project_id: str) -> Response:
        project = get_object_or_404(
            ProjectAccess.projects_for(request.user), pk=project_id,
        )
        return Response(ActiveRuns().snapshot(project.id), status=status.HTTP_200_OK)
