"""Manual trigger for the backend-driven PR reviewer.

`POST /api/github/projects/{project_id}/prs/{pr_number}/review`

Called by the frontend when someone asks for a review of a PR, from
the "Re-review" button on a PR card most often. It goes through
`TaskService.trigger_pr_review`, as every request for a review does:
a ticket not yet handed over moves to In review first. The review
runs in a Celery worker, so the request returns at once, queued.

The URL is still keyed on the pull request because that is what the
card holds, but the review is not: it judges the change against the
ticket it was meant to deliver, so the number is resolved to a task
here and refused if it belongs to none. A pull request opened outside
the sprint flow has nothing to be judged against.

Auth is the normal session/JWT pair (`IsAuthenticated`). Project
access is enforced by `ProjectAccess.projects_for` — same boundary
the `ProjectViewSet` uses.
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

from apps.github.services.code_review import ReviewTarget

__all__ = ['ReviewRequestView']

logger = logging.getLogger('apps.github.pr_review')


class ReviewRequestView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=None,
        responses={202: None, 404: None, 409: None},
    )
    def post(
        self,
        request: Request,
        project_id: str,
        pr_number: int,
    ) -> Response:
        # Filter on `user` rather than rely on the ViewSet permission
        # plumbing — this endpoint is standalone, not nested under
        # `ProjectViewSet`.
        project = get_object_or_404(
            ProjectAccess.projects_for(request.user), pk=project_id,
        )

        # Cheap precondition checks so the frontend gets an immediate
        # 409 instead of a queued pass that dies in the worker. The
        # reviewer checks again, so this is belt-and-braces.
        if not project.repo_full_name:
            return Response(
                {'detail': 'Project is not linked to a GitHub repo.'},
                status=status.HTTP_409_CONFLICT,
            )
        if not project.github_installation_id:
            return Response(
                {
                    'detail': (
                        'The Blacksmith App is not installed on this '
                        "project's repo yet."
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        task = ReviewTarget.for_pull_request(project.id, pr_number)
        if task is None:
            return Response(
                {
                    'detail': (
                        'No sprint task is linked to this pull request, '
                        'so there is no ticket to review it against.'
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        # Lazy: apps.github takes no module-level dependency on apps.sprints' services.
        from apps.sprints.services import ActorContext, TaskMutationError, TaskService

        try:
            TaskService().trigger_pr_review(actor=ActorContext(user=request.user), task=task)
        except TaskMutationError as refused:
            return Response({'detail': str(refused)}, status=status.HTTP_409_CONFLICT)
        logger.info(
            'pr review queued: project=%s pr=%s task=%s',
            project.id, pr_number, task.pk,
        )
        return Response(
            {
                'status': 'queued',
                'task_id': str(task.pk),
                'pr_number': pr_number,
            },
            status=status.HTTP_202_ACCEPTED,
        )
