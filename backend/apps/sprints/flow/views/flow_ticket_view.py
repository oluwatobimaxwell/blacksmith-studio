from __future__ import annotations

from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.sprints.models import Task


class FlowTicketView(APIView):
    """A change to one Flow ticket, by somebody on its project. Answers 204: open boards get the ticket live."""

    permission_classes = [IsAuthenticated]

    @staticmethod
    def ticket(request: Request, task_id) -> Task:
        task = (
            Task.objects.filter(ProjectAccess.member_q(request.user, 'sprint__project'), pk=task_id)
            .select_related('sprint__project')
            .first()
        )
        if task is None:
            raise NotFound('No such ticket, or you are not on its project.')
        return task
