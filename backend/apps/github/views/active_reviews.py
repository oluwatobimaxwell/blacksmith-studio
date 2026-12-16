"""What is being reviewed on a project, and how to stop it.

`GET  /api/github/projects/{project_id}/active-reviews`
`POST /api/github/projects/{project_id}/active-reviews/{pr}/cancel`

The snapshot is for the reviewing banner and the drawer behind it. The
same snapshot is sent on the project's v2 channel whenever it changes;
a freshly-opened tab needs to know what is in flight *right now*, and
that is the GET's job.

Each entry carries its state (`queued`, `reviewing` or `cancelled`),
when it entered that state, its linked task, and the steps the read
has taken so far — so the drawer can say what is happening and offer a
way through to the ticket without a second round-trip.

The steps matter most to the tab that was not open when the review
started. The socket carries each one as it happens, which serves
whoever was already watching; this is what fills the panel for
everyone else.

Cancelling is a request, not a kill — `ReviewPresence.request_cancel`
explains why. Both live behind `ProjectAccess`: anyone who can see a
review running can stop it.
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

from apps.github.services.active_reviews import ActiveReviews

logger = logging.getLogger(__name__)

__all__ = ['ActiveReviewsView', 'CancelActiveReviewView']


class ActiveReviewsView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=None,
        responses={200: None, 404: None},
    )
    def get(
        self,
        request: Request,
        project_id: str,
    ) -> Response:
        project = get_object_or_404(
            ProjectAccess.projects_for(request.user), pk=project_id,
        )
        return Response(ActiveReviews().snapshot(project.id), status=status.HTTP_200_OK)


class CancelActiveReviewView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=None,
        responses={200: None, 404: None},
    )
    def post(
        self, request: Request, project_id: str, pr_number: int,
    ) -> Response:
        """Ask the pass on this pull request to stop.

        Answers 200 either way. A review that has already finished is
        not an error — the reader pressed a button on something that
        was true a moment ago, and the snapshot in the response tells
        them what is true now.
        """
        project = get_object_or_404(
            ProjectAccess.projects_for(request.user), pk=project_id,
        )
        reviews = ActiveReviews()
        cancelled = reviews.cancel(project.id, pr_number)
        if not cancelled:
            logger.info(
                'active reviews: nothing to cancel on %s PR #%s',
                project.id, pr_number,
            )
        return Response(
            {
                **reviews.snapshot(project.id),
                'cancelled': cancelled,
            },
            status=status.HTTP_200_OK,
        )
