"""`POST /api/projects/<project_id>/security/fix-tickets/`: a ticket for what one fix clears, in the sprint picked."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.sprints.models import Sprint

from apps.security.exceptions import FixTicketRefused
from apps.security.serializers import FixTicketInputSerializer, FixTicketSerializer
from apps.security.services import FixTickets

__all__ = ['SecurityFixTicketsView']


class SecurityFixTicketsView(APIView):
    """Whoever may plan the project's sprints."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=FixTicketInputSerializer, responses={201: FixTicketSerializer})
    def post(self, request, project_id):
        project = ProjectAccess.require_project(request.user, project_id)
        ProjectAccess.require_can_manage_sprints(request.user, project)
        given = FixTicketInputSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        sprint = None
        if given.validated_data.get('sprint_id'):
            sprint = Sprint.of_project(project, given.validated_data['sprint_id'])
            if sprint is None:
                raise ValidationError({'sprint_id': 'That sprint is not on this project.'})
        try:
            task = FixTickets().create(project, given.validated_data['finding_ids'], user=request.user, sprint=sprint)
        except FixTicketRefused as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(FixTicketSerializer(task).data, status=status.HTTP_201_CREATED)
